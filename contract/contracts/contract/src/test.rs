#![cfg(test)]
use super::*;
use soroban_sdk::{testutils::Address as _, Address, Env, Vec};

fn make_payees(env: &Env, addresses: &[Address]) -> Vec<Address> {
    let mut v = Vec::new(env);
    for a in addresses {
        v.push_back(a.clone());
    }
    v
}

fn setup() -> (Env, Address, Address) {
    let env = Env::default();
    env.mock_all_auths();
    let admin = Address::generate(&env);
    #[allow(deprecated)]
    let token = env.register_stellar_asset_contract(admin.clone());
    (env, token, admin)
}

fn init_contract<'a>(env: &'a Env, token: &Address, admin: &Address) -> EarmarkClient<'a> {
    let contract_id = env.register(Earmark, ());
    let client = EarmarkClient::new(env, &contract_id);
    client.initialize(token, admin);
    client
}

#[test]
fn test_initialize() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let result = client.try_get_purse(&1);
    assert!(result.is_err());
}

#[test]
fn test_create_purse() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);

    let payees = make_payees(&env, &[payee]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);
    assert_eq!(id, 1);

    let purse = client.get_purse(&id);
    assert_eq!(purse.sponsor, sponsor);
    assert_eq!(purse.beneficiary, beneficiary);
    assert_eq!(purse.balance, 1000);
    assert!(purse.active);
    assert_eq!(purse.expiry, 1_000_000);
}

#[test]
fn test_create_multiple_purses() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &3000);
    let payees = make_payees(&env, &[payee]);

    let id1 = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);
    let id2 = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);
    let id3 = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    assert_eq!(id1, 1);
    assert_eq!(id2, 2);
    assert_eq!(id3, 3);
}

#[test]
#[should_panic(expected = "amount must be positive")]
fn test_create_purse_zero_amount() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    let payees = make_payees(&env, &[payee]);
    client.create_purse(&sponsor, &beneficiary, &0, &payees, &1_000_000);
}

#[test]
#[should_panic(expected = "must have at least one payee")]
fn test_create_purse_empty_payees() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);

    let payees = Vec::new(&env);
    client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);
}

#[test]
fn test_spend() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee.clone()]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    client.spend(&beneficiary, &id, &payee.clone(), &400);

    let purse = client.get_purse(&id);
    assert_eq!(purse.balance, 600);

    let payee_balance = soroban_sdk::token::Client::new(&env, &token).balance(&payee);
    assert_eq!(payee_balance, 400);
}

#[test]
fn test_spend_multiple_times() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee.clone()]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    client.spend(&beneficiary, &id, &payee.clone(), &200);
    client.spend(&beneficiary, &id, &payee.clone(), &300);
    client.spend(&beneficiary, &id, &payee.clone(), &100);

    let purse = client.get_purse(&id);
    assert_eq!(purse.balance, 400);

    let payee_balance = soroban_sdk::token::Client::new(&env, &token).balance(&payee);
    assert_eq!(payee_balance, 600);
}

#[test]
#[should_panic(expected = "caller is not the beneficiary")]
fn test_spend_wrong_caller() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);
    let attacker = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee.clone()]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    client.spend(&attacker, &id, &payee, &100);
}

#[test]
#[should_panic(expected = "payee not in allowlist")]
fn test_spend_disallowed_payee() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);
    let rogue = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    client.spend(&beneficiary, &id, &rogue, &100);
}

#[test]
#[should_panic(expected = "purse has expired")]
fn test_spend_expired() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee.clone()]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &0);

    client.spend(&beneficiary, &id, &payee, &100);
}

#[test]
#[should_panic(expected = "insufficient balance")]
fn test_spend_insufficient_balance() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee.clone()]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    client.spend(&beneficiary, &id, &payee, &1001);
}

#[test]
#[should_panic(expected = "amount must be positive")]
fn test_spend_zero_amount() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee.clone()]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    client.spend(&beneficiary, &id, &payee, &0);
}

#[test]
#[should_panic(expected = "purse is revoked")]
fn test_spend_revoked_purse() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee.clone()]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    client.revoke(&sponsor, &id);
    client.spend(&beneficiary, &id, &payee, &100);
}

#[test]
fn test_add_payee() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee1 = Address::generate(&env);
    let payee2 = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee1]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    client.add_payee(&sponsor, &id, &payee2);
    assert!(client.is_payee_allowed(&id, &payee2));

    client.spend(&beneficiary, &id, &payee2, &500);
    let purse = client.get_purse(&id);
    assert_eq!(purse.balance, 500);
}

#[test]
#[should_panic(expected = "payee already allowed")]
fn test_add_payee_duplicate() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee.clone()]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    client.add_payee(&sponsor, &id, &payee);
}

#[test]
fn test_remove_payee() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee1 = Address::generate(&env);
    let payee2 = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee1.clone(), payee2.clone()]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    client.remove_payee(&sponsor, &id, &payee1);
    assert!(!client.is_payee_allowed(&id, &payee1));
    assert!(client.is_payee_allowed(&id, &payee2));
}

#[test]
#[should_panic(expected = "payee not in allowlist")]
fn test_remove_payee_not_in_list() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);
    let stranger = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    client.remove_payee(&sponsor, &id, &stranger);
}

#[test]
fn test_reclaim_after_expiry() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee]);
    // expiry=0 means already expired at default ledger time 0
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &0);

    // Can't spend from expired purse
    // Reclaim the full amount
    client.reclaim(&sponsor, &id);

    let purse = client.get_purse(&id);
    assert_eq!(purse.balance, 0);
    assert!(!purse.active);

    let sponsor_balance = soroban_sdk::token::Client::new(&env, &token).balance(&sponsor);
    assert_eq!(sponsor_balance, 1000);
}

#[test]
#[should_panic(expected = "not yet expired")]
fn test_reclaim_before_expiry() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    client.reclaim(&sponsor, &id);
}

#[test]
fn test_revoke() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    client.revoke(&sponsor, &id);

    let purse = client.get_purse(&id);
    assert_eq!(purse.balance, 0);
    assert!(!purse.active);

    let sponsor_balance = soroban_sdk::token::Client::new(&env, &token).balance(&sponsor);
    assert_eq!(sponsor_balance, 1000);
}

#[test]
#[should_panic(expected = "purse already closed")]
fn test_revoke_twice() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    client.revoke(&sponsor, &id);
    client.revoke(&sponsor, &id);
}

#[test]
#[should_panic(expected = "purse already closed")]
fn test_reclaim_after_revoke() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &0);

    client.revoke(&sponsor, &id);
    client.reclaim(&sponsor, &id);
}

#[test]
fn test_get_remaining() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee.clone()]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    assert_eq!(client.get_remaining(&id), 1000);
    client.spend(&beneficiary, &id, &payee, &250);
    assert_eq!(client.get_remaining(&id), 750);
}

#[test]
fn test_is_payee_allowed() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);
    let stranger = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &1000);
    let payees = make_payees(&env, &[payee.clone()]);
    let id = client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    assert!(client.is_payee_allowed(&id, &payee));
    assert!(!client.is_payee_allowed(&id, &stranger));
}

#[test]
fn test_get_purses_by_sponsor() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &2000);
    let payees = make_payees(&env, &[payee]);

    client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);
    client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    let purses = client.get_purses_by_sponsor(&sponsor);
    assert_eq!(purses.len(), 2);
}

#[test]
fn test_get_purses_by_beneficiary() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &2000);
    let payees = make_payees(&env, &[payee]);

    client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);
    client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    let purses = client.get_purses_by_beneficiary(&beneficiary);
    assert_eq!(purses.len(), 2);
}

#[test]
fn test_get_purses_by_payee() {
    let (env, token, admin) = setup();
    let client = init_contract(&env, &token, &admin);
    let sponsor = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let payee = Address::generate(&env);

    soroban_sdk::token::StellarAssetClient::new(&env, &token).mint(&sponsor, &2000);
    let payees = make_payees(&env, &[payee.clone()]);

    client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);
    client.create_purse(&sponsor, &beneficiary, &1000, &payees, &1_000_000);

    let purses = client.get_purses_by_payee(&payee);
    assert_eq!(purses.len(), 2);
}
