#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, Env,
};

const INSTANCE_BUMP_LEDGERS: u32 = 30 * 17_280;
const INSTANCE_LIFETIME_THRESHOLD: u32 = INSTANCE_BUMP_LEDGERS - 17_280;
const WORKER_BUMP_LEDGERS: u32 = 90 * 17_280;
const WORKER_LIFETIME_THRESHOLD: u32 = WORKER_BUMP_LEDGERS - 17_280;

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub enum WorkerStatus {
    Active,
    Closed,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub struct Policy {
    pub admin: Address,
    pub asset: Address,
    pub total_funded: i128,
    pub total_disbursed: i128,
    pub total_repaid: i128,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub struct Worker {
    pub employer: Address,
    pub advance_limit: i128,
    pub accrued: i128,
    pub outstanding: i128,
    pub total_drawn: i128,
    pub total_repaid: i128,
    pub status: WorkerStatus,
}

#[derive(Clone)]
#[contracttype]
enum DataKey {
    Policy,
    Worker(Address),
    Draw(Address, u64),
    Repayment(Address, u64),
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[contracterror]
#[repr(u32)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    WorkerExists = 3,
    WorkerNotFound = 4,
    InvalidAmount = 5,
    InvalidLimit = 6,
    InvalidStatus = 7,
    InsufficientAccrued = 8,
    LimitExceeded = 9,
    DrawAlreadyProcessed = 10,
    RepaymentAlreadyProcessed = 11,
    RepaymentExceedsOutstanding = 12,
    OutstandingBalance = 13,
    InsufficientFunds = 14,
}

#[contract]
pub struct WagePolicy;

#[contractevent(data_format = "single-value")]
pub struct PolicyInitialized {
    pub admin: Address,
}

#[contractevent]
pub struct WorkerRegistered {
    pub worker: Address,
    pub employer: Address,
}

#[contractevent]
pub struct PoolFunded {
    pub funder: Address,
    pub amount: i128,
}

#[contractevent]
pub struct WagesAccrued {
    pub worker: Address,
    pub amount: i128,
}

#[contractevent]
pub struct AdvanceDrawn {
    pub worker: Address,
    pub draw_id: u64,
    pub amount: i128,
}

#[contractevent]
pub struct AdvanceRepaid {
    pub worker: Address,
    pub repayment_id: u64,
    pub amount: i128,
}

#[contractevent(data_format = "single-value")]
pub struct WorkerClosed {
    pub worker: Address,
}

#[contractimpl]
impl WagePolicy {
    pub fn init_policy(e: Env, admin: Address, asset: Address) -> Result<(), Error> {
        if e.storage().instance().has(&DataKey::Policy) {
            return Err(Error::AlreadyInitialized);
        }

        admin.require_auth();
        let policy = Policy {
            admin: admin.clone(),
            asset,
            total_funded: 0,
            total_disbursed: 0,
            total_repaid: 0,
        };
        e.storage().instance().set(&DataKey::Policy, &policy);
        e.storage()
            .instance()
            .extend_ttl(INSTANCE_LIFETIME_THRESHOLD, INSTANCE_BUMP_LEDGERS);
        PolicyInitialized { admin }.publish(&e);
        Ok(())
    }

    pub fn get_policy(e: Env) -> Result<Policy, Error> {
        Self::read_policy(&e)
    }

    pub fn fund_pool(e: Env, funder: Address, amount: i128) -> Result<(), Error> {
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }

        let mut policy = Self::read_policy(&e)?;
        funder.require_auth();
        token::Client::new(&e, &policy.asset).transfer(
            &funder,
            &e.current_contract_address(),
            &amount,
        );
        policy.total_funded += amount;
        Self::write_policy(&e, &policy);
        PoolFunded { funder, amount }.publish(&e);
        Ok(())
    }

    pub fn register_worker(
        e: Env,
        worker: Address,
        employer: Address,
        advance_limit: i128,
    ) -> Result<(), Error> {
        if advance_limit <= 0 {
            return Err(Error::InvalidLimit);
        }

        let policy = Self::read_policy(&e)?;
        policy.admin.require_auth();
        let key = DataKey::Worker(worker.clone());
        if e.storage().persistent().has(&key) {
            return Err(Error::WorkerExists);
        }

        let state = Worker {
            employer: employer.clone(),
            advance_limit,
            accrued: 0,
            outstanding: 0,
            total_drawn: 0,
            total_repaid: 0,
            status: WorkerStatus::Active,
        };
        e.storage().persistent().set(&key, &state);
        e.storage()
            .persistent()
            .extend_ttl(&key, WORKER_LIFETIME_THRESHOLD, WORKER_BUMP_LEDGERS);
        WorkerRegistered { worker, employer }.publish(&e);
        Ok(())
    }

    pub fn get_worker(e: Env, worker: Address) -> Result<Worker, Error> {
        e.storage()
            .persistent()
            .get(&DataKey::Worker(worker))
            .ok_or(Error::WorkerNotFound)
    }

    pub fn accrue(e: Env, worker: Address, amount: i128) -> Result<(), Error> {
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }

        let key = DataKey::Worker(worker.clone());
        let mut state: Worker = e
            .storage()
            .persistent()
            .get(&key)
            .ok_or(Error::WorkerNotFound)?;
        if state.status != WorkerStatus::Active {
            return Err(Error::InvalidStatus);
        }
        state.employer.require_auth();
        state.accrued += amount;
        e.storage().persistent().set(&key, &state);
        e.storage()
            .persistent()
            .extend_ttl(&key, WORKER_LIFETIME_THRESHOLD, WORKER_BUMP_LEDGERS);
        WagesAccrued { worker, amount }.publish(&e);
        Ok(())
    }

    pub fn draw(e: Env, worker: Address, draw_id: u64, amount: i128) -> Result<(), Error> {
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }

        let mut policy = Self::read_policy(&e)?;
        let worker_key = DataKey::Worker(worker.clone());
        let mut state: Worker = e
            .storage()
            .persistent()
            .get(&worker_key)
            .ok_or(Error::WorkerNotFound)?;
        if state.status != WorkerStatus::Active {
            return Err(Error::InvalidStatus);
        }

        let draw_key = DataKey::Draw(worker.clone(), draw_id);
        if e.storage().persistent().get(&draw_key).unwrap_or(false) {
            return Err(Error::DrawAlreadyProcessed);
        }
        if amount > state.accrued {
            return Err(Error::InsufficientAccrued);
        }
        if amount > state.advance_limit - state.outstanding {
            return Err(Error::LimitExceeded);
        }
        let token_client = token::Client::new(&e, &policy.asset);
        if token_client.balance(&e.current_contract_address()) < amount {
            return Err(Error::InsufficientFunds);
        }

        worker.require_auth();
        token_client.transfer(&e.current_contract_address(), &worker, &amount);
        state.accrued -= amount;
        state.outstanding += amount;
        state.total_drawn += amount;
        e.storage().persistent().set(&worker_key, &state);
        e.storage().persistent().extend_ttl(
            &worker_key,
            WORKER_LIFETIME_THRESHOLD,
            WORKER_BUMP_LEDGERS,
        );
        e.storage().persistent().set(&draw_key, &true);
        e.storage().persistent().extend_ttl(
            &draw_key,
            WORKER_LIFETIME_THRESHOLD,
            WORKER_BUMP_LEDGERS,
        );
        policy.total_disbursed += amount;
        Self::write_policy(&e, &policy);
        AdvanceDrawn {
            worker,
            draw_id,
            amount,
        }
        .publish(&e);
        Ok(())
    }

    pub fn repay(e: Env, worker: Address, repayment_id: u64, amount: i128) -> Result<(), Error> {
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }

        let mut policy = Self::read_policy(&e)?;
        let worker_key = DataKey::Worker(worker.clone());
        let mut state: Worker = e
            .storage()
            .persistent()
            .get(&worker_key)
            .ok_or(Error::WorkerNotFound)?;
        if state.status != WorkerStatus::Active {
            return Err(Error::InvalidStatus);
        }

        let repayment_key = DataKey::Repayment(worker.clone(), repayment_id);
        if e.storage()
            .persistent()
            .get(&repayment_key)
            .unwrap_or(false)
        {
            return Err(Error::RepaymentAlreadyProcessed);
        }
        if amount > state.outstanding {
            return Err(Error::RepaymentExceedsOutstanding);
        }

        worker.require_auth();
        token::Client::new(&e, &policy.asset).transfer(
            &worker,
            &e.current_contract_address(),
            &amount,
        );
        state.outstanding -= amount;
        state.total_repaid += amount;
        e.storage().persistent().set(&worker_key, &state);
        e.storage().persistent().extend_ttl(
            &worker_key,
            WORKER_LIFETIME_THRESHOLD,
            WORKER_BUMP_LEDGERS,
        );
        e.storage().persistent().set(&repayment_key, &true);
        e.storage().persistent().extend_ttl(
            &repayment_key,
            WORKER_LIFETIME_THRESHOLD,
            WORKER_BUMP_LEDGERS,
        );
        policy.total_repaid += amount;
        Self::write_policy(&e, &policy);
        AdvanceRepaid {
            worker,
            repayment_id,
            amount,
        }
        .publish(&e);
        Ok(())
    }

    pub fn close(e: Env, worker: Address) -> Result<(), Error> {
        let key = DataKey::Worker(worker.clone());
        let mut state: Worker = e
            .storage()
            .persistent()
            .get(&key)
            .ok_or(Error::WorkerNotFound)?;
        if state.status != WorkerStatus::Active {
            return Err(Error::InvalidStatus);
        }
        if state.outstanding != 0 {
            return Err(Error::OutstandingBalance);
        }

        worker.require_auth();
        state.status = WorkerStatus::Closed;
        e.storage().persistent().set(&key, &state);
        e.storage()
            .persistent()
            .extend_ttl(&key, WORKER_LIFETIME_THRESHOLD, WORKER_BUMP_LEDGERS);
        WorkerClosed { worker }.publish(&e);
        Ok(())
    }
}

impl WagePolicy {
    fn read_policy(e: &Env) -> Result<Policy, Error> {
        e.storage()
            .instance()
            .get(&DataKey::Policy)
            .ok_or(Error::NotInitialized)
    }

    fn write_policy(e: &Env, policy: &Policy) {
        e.storage().instance().set(&DataKey::Policy, policy);
        e.storage()
            .instance()
            .extend_ttl(INSTANCE_LIFETIME_THRESHOLD, INSTANCE_BUMP_LEDGERS);
    }
}

#[cfg(test)]
mod test {
    extern crate std;

    use super::{Error, WagePolicy, WagePolicyClient, WorkerStatus};
    use soroban_sdk::{testutils::Address as _, token, Address, Env};

    struct Fixture<'a> {
        client: WagePolicyClient<'a>,
        worker: Address,
        funder: Address,
        asset: Address,
    }

    fn setup<'a>(e: &'a Env) -> Fixture<'a> {
        let admin = Address::generate(e);
        let employer = Address::generate(e);
        let worker = Address::generate(e);
        let funder = Address::generate(e);
        let asset_admin = Address::generate(e);
        let asset = e.register_stellar_asset_contract_v2(asset_admin).address();
        let contract_id = e.register(WagePolicy, ());
        let client = WagePolicyClient::new(e, &contract_id);

        e.mock_all_auths();
        client.init_policy(&admin, &asset);
        client.register_worker(&worker, &employer, &100_i128);

        Fixture {
            client,
            worker,
            funder,
            asset,
        }
    }

    #[test]
    fn accrue_draw_repay_close_round_trip() {
        let e = Env::default();
        let fixture = setup(&e);
        let token_client = token::StellarAssetClient::new(&e, &fixture.asset);
        token_client.mint(&fixture.funder, &200_i128);
        fixture.client.fund_pool(&fixture.funder, &200_i128);

        fixture.client.accrue(&fixture.worker, &80_i128);
        fixture.client.draw(&fixture.worker, &1, &50_i128);
        assert_eq!(token_client.balance(&fixture.worker), 50);
        assert_eq!(fixture.client.get_worker(&fixture.worker).outstanding, 50);

        token_client.mint(&fixture.worker, &50_i128);
        fixture.client.repay(&fixture.worker, &1, &50_i128);
        fixture.client.close(&fixture.worker);
        assert_eq!(
            fixture.client.get_worker(&fixture.worker).status,
            WorkerStatus::Closed
        );
        assert_eq!(fixture.client.get_policy().total_repaid, 50);
    }

    #[test]
    fn draw_and_repay_ids_are_idempotent_and_close_needs_zero_balance() {
        let e = Env::default();
        let fixture = setup(&e);
        let token_client = token::StellarAssetClient::new(&e, &fixture.asset);
        token_client.mint(&fixture.funder, &200_i128);
        fixture.client.fund_pool(&fixture.funder, &200_i128);
        fixture.client.accrue(&fixture.worker, &80_i128);
        fixture.client.draw(&fixture.worker, &9, &40_i128);

        assert_eq!(
            fixture
                .client
                .try_draw(&fixture.worker, &9, &10_i128)
                .unwrap_err()
                .unwrap(),
            Error::DrawAlreadyProcessed
        );
        assert_eq!(
            fixture
                .client
                .try_close(&fixture.worker)
                .unwrap_err()
                .unwrap(),
            Error::OutstandingBalance
        );

        token_client.mint(&fixture.worker, &40_i128);
        fixture.client.repay(&fixture.worker, &5, &40_i128);
        assert_eq!(
            fixture
                .client
                .try_repay(&fixture.worker, &5, &1_i128)
                .unwrap_err()
                .unwrap(),
            Error::RepaymentAlreadyProcessed
        );
    }
}
