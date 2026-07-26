#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, Symbol, Vec};

#[contracttype]
#[derive(Clone)]
pub struct Config {
    pub token: Address,
    pub admin: Address,
}

#[contracttype]
#[derive(Clone)]
pub struct Purse {
    pub id: u32,
    pub sponsor: Address,
    pub beneficiary: Address,
    pub balance: i128,
    pub allowed_payees: Vec<Address>,
    pub expiry: u64,
    pub active: bool,
}

#[contracttype]
pub enum DataKey {
    Config,
    NextId,
    Purse(u32),
    SponsorPurses(Address),
    BeneficiaryPurses(Address),
    PayeePurses(Address),
}

#[contract]
pub struct Earmark;

#[contractimpl]
impl Earmark {
    // ── Initialization ──────────────────────────────────────────────
    pub fn initialize(env: Env, token: Address, admin: Address) {
        assert!(
            !env.storage().instance().has(&DataKey::Config),
            "already initialized"
        );
        env.storage()
            .instance()
            .set(&DataKey::Config, &Config { token, admin });
        env.storage().instance().set(&DataKey::NextId, &1u32);
        env.storage().instance().extend_ttl(100_000, 200_000);
    }

    // ── Create ──────────────────────────────────────────────────────
    pub fn create_purse(
        env: Env,
        sponsor: Address,
        beneficiary: Address,
        amount: i128,
        allowed_payees: Vec<Address>,
        expiry: u64,
    ) -> u32 {
        sponsor.require_auth();
        assert!(amount > 0, "amount must be positive");
        assert!(
            !allowed_payees.is_empty(),
            "must have at least one payee"
        );

        let config = Self::config(&env);
        soroban_sdk::token::Client::new(&env, &config.token)
            .transfer(&sponsor, &env.current_contract_address(), &amount);

        let purse_id: u32 = env.storage().instance().get(&DataKey::NextId).unwrap();
        env.storage()
            .instance()
            .set(&DataKey::NextId, &(purse_id + 1));

        let purse = Purse {
            id: purse_id,
            sponsor: sponsor.clone(),
            beneficiary: beneficiary.clone(),
            balance: amount,
            allowed_payees: allowed_payees.clone(),
            expiry,
            active: true,
        };
        env.storage()
            .persistent()
            .set(&DataKey::Purse(purse_id), &purse);
        env.storage()
            .persistent()
            .extend_ttl(&DataKey::Purse(purse_id), 100_000, 200_000);

        Self::add_to_index(&env, &DataKey::SponsorPurses(sponsor.clone()), purse_id);
        Self::add_to_index(&env, &DataKey::BeneficiaryPurses(beneficiary), purse_id);
        for payee in allowed_payees.iter() {
            Self::add_to_index(&env, &DataKey::PayeePurses(payee), purse_id);
        }

        env.events().publish(
            (Symbol::new(&env, "purse_created"),),
            (sponsor, purse_id, amount, env.ledger().timestamp()),
        );

        purse_id
    }

    // ── Spend ───────────────────────────────────────────────────────
    pub fn spend(env: Env, caller: Address, purse_id: u32, payee: Address, amount: i128) {
        caller.require_auth();
        let config = Self::config(&env);
        let mut purse = Self::purse(&env, purse_id);

        assert!(purse.active, "purse is revoked");
        assert!(
            caller == purse.beneficiary,
            "caller is not the beneficiary"
        );
        assert!(
            env.ledger().timestamp() < purse.expiry,
            "purse has expired"
        );
        assert!(amount > 0, "amount must be positive");
        assert!(amount <= purse.balance, "insufficient balance");
        assert!(
            purse.allowed_payees.contains(&payee),
            "payee not in allowlist"
        );

        soroban_sdk::token::Client::new(&env, &config.token)
            .transfer(&env.current_contract_address(), &payee, &amount);

        purse.balance -= amount;
        env.storage()
            .persistent()
            .set(&DataKey::Purse(purse_id), &purse);
        env.storage()
            .persistent()
            .extend_ttl(&DataKey::Purse(purse_id), 100_000, 200_000);

        env.events().publish(
            (Symbol::new(&env, "funds_spent"),),
            (caller, purse_id, payee, amount, env.ledger().timestamp()),
        );
    }

    // ── Manage allowlist ────────────────────────────────────────────
    pub fn add_payee(env: Env, sponsor: Address, purse_id: u32, payee: Address) {
        sponsor.require_auth();
        let mut purse = Self::purse(&env, purse_id);
        assert!(purse.active, "purse is revoked");
        assert!(sponsor == purse.sponsor, "not the sponsor");
        assert!(
            !purse.allowed_payees.contains(&payee),
            "payee already allowed"
        );

        purse.allowed_payees.push_back(payee.clone());
        env.storage()
            .persistent()
            .set(&DataKey::Purse(purse_id), &purse);

        Self::add_to_index(&env, &DataKey::PayeePurses(payee.clone()), purse_id);

        env.events().publish(
            (Symbol::new(&env, "payee_added"),),
            (sponsor, purse_id, payee, env.ledger().timestamp()),
        );
    }

    pub fn remove_payee(env: Env, sponsor: Address, purse_id: u32, payee: Address) {
        sponsor.require_auth();
        let mut purse = Self::purse(&env, purse_id);
        assert!(purse.active, "purse is revoked");
        assert!(sponsor == purse.sponsor, "not the sponsor");
        assert!(
            purse.allowed_payees.contains(&payee),
            "payee not in allowlist"
        );

        purse.allowed_payees = Self::filter_address(&env, purse.allowed_payees, &payee);
        env.storage()
            .persistent()
            .set(&DataKey::Purse(purse_id), &purse);

        Self::remove_from_index(&env, &DataKey::PayeePurses(payee.clone()), purse_id);

        env.events().publish(
            (Symbol::new(&env, "payee_removed"),),
            (sponsor, purse_id, payee, env.ledger().timestamp()),
        );
    }

    // ── Reclaim / Revoke ────────────────────────────────────────────
    pub fn reclaim(env: Env, sponsor: Address, purse_id: u32) {
        sponsor.require_auth();
        let config = Self::config(&env);
        let mut purse = Self::purse(&env, purse_id);

        assert!(purse.active, "purse already closed");
        assert!(sponsor == purse.sponsor, "not the sponsor");
        assert!(
            env.ledger().timestamp() >= purse.expiry,
            "not yet expired"
        );

        let amount = purse.balance;
        if amount > 0 {
            soroban_sdk::token::Client::new(&env, &config.token)
                .transfer(&env.current_contract_address(), &sponsor, &amount);
        }

        purse.balance = 0;
        purse.active = false;
        env.storage()
            .persistent()
            .set(&DataKey::Purse(purse_id), &purse);

        env.events().publish(
            (Symbol::new(&env, "purse_reclaimed"),),
            (sponsor, purse_id, amount, env.ledger().timestamp()),
        );
    }

    pub fn revoke(env: Env, sponsor: Address, purse_id: u32) {
        sponsor.require_auth();
        let config = Self::config(&env);
        let mut purse = Self::purse(&env, purse_id);

        assert!(purse.active, "purse already closed");
        assert!(sponsor == purse.sponsor, "not the sponsor");

        let amount = purse.balance;
        if amount > 0 {
            soroban_sdk::token::Client::new(&env, &config.token)
                .transfer(&env.current_contract_address(), &sponsor, &amount);
        }

        purse.balance = 0;
        purse.active = false;
        env.storage()
            .persistent()
            .set(&DataKey::Purse(purse_id), &purse);

        env.events().publish(
            (Symbol::new(&env, "purse_revoked"),),
            (sponsor, purse_id, amount, env.ledger().timestamp()),
        );
    }

    // ── Read-only views ─────────────────────────────────────────────
    pub fn get_purse(env: Env, purse_id: u32) -> Purse {
        Self::purse(&env, purse_id)
    }

    pub fn get_remaining(env: Env, purse_id: u32) -> i128 {
        Self::purse(&env, purse_id).balance
    }

    pub fn is_payee_allowed(env: Env, purse_id: u32, payee: Address) -> bool {
        Self::purse(&env, purse_id)
            .allowed_payees
            .contains(&payee)
    }

    pub fn get_purses_by_sponsor(env: Env, sponsor: Address) -> Vec<Purse> {
        Self::purses_for(&env, &DataKey::SponsorPurses(sponsor))
    }

    pub fn get_purses_by_beneficiary(env: Env, beneficiary: Address) -> Vec<Purse> {
        Self::purses_for(&env, &DataKey::BeneficiaryPurses(beneficiary))
    }

    pub fn get_purses_by_payee(env: Env, payee: Address) -> Vec<Purse> {
        Self::purses_for(&env, &DataKey::PayeePurses(payee))
    }

    // ── Private helpers ─────────────────────────────────────────────
    fn config(env: &Env) -> Config {
        env.storage()
            .instance()
            .get(&DataKey::Config)
            .expect("not initialized")
    }

    fn purse(env: &Env, id: u32) -> Purse {
        env.storage()
            .persistent()
            .get(&DataKey::Purse(id))
            .expect("purse not found")
    }

    fn purses_for(env: &Env, key: &DataKey) -> Vec<Purse> {
        let ids: Vec<u32> = env
            .storage()
            .persistent()
            .get(key)
            .unwrap_or(Vec::new(env));
        let mut result = Vec::new(env);
        for id in ids.iter() {
            if let Some(p) = env
                .storage()
                .persistent()
                .get::<_, Purse>(&DataKey::Purse(id))
            {
                result.push_back(p);
            }
        }
        result
    }

    fn add_to_index(env: &Env, key: &DataKey, purse_id: u32) {
        let mut ids: Vec<u32> = env
            .storage()
            .persistent()
            .get(key)
            .unwrap_or(Vec::new(env));
        if !ids.contains(&purse_id) {
            ids.push_back(purse_id);
            env.storage().persistent().set(key, &ids);
        }
    }

    fn remove_from_index(env: &Env, key: &DataKey, purse_id: u32) {
        let ids: Vec<u32> = env
            .storage()
            .persistent()
            .get(key)
            .unwrap_or(Vec::new(env));
        let mut new_ids = Vec::new(env);
        for id in ids.iter() {
            if id != purse_id {
                new_ids.push_back(id);
            }
        }
        env.storage().persistent().set(key, &new_ids);
    }

    fn filter_address(env: &Env, vec: Vec<Address>, item: &Address) -> Vec<Address> {
        let mut result = Vec::new(env);
        for addr in vec.iter() {
            if addr != *item {
                result.push_back(addr);
            }
        }
        result
    }
}

mod test;
