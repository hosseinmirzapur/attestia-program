use anchor_lang::prelude::*;

pub mod account_types;
pub mod contexts;
pub mod errors;
pub mod events;
pub mod state;
pub mod utils;

use contexts::*;

declare_id!("8fv3NFd6jaC8WCceZXj9TsKgz5hHLhjkTAWE96gAsRh3");

#[program]
pub mod attestia_program {
    use super::*;

    pub fn create_schema(
        ctx: Context<CreateSchema>,
        name: String,
        description: String,
    ) -> Result<()> {
        ctx.accounts.handle(name, description)
    }

    pub fn create_attestation(
        ctx: Context<CreateAttestation>,
        schema_id: Pubkey,
        data_hash: [u8; 32],
    ) -> Result<()> {
        ctx.accounts.handle(schema_id, data_hash)
    }
}
