use anchor_lang::prelude::*;

use crate::state::constants::*;

#[account]
#[derive(InitSpace)]
pub struct SchemaAccount {
    pub creator: Pubkey,
    #[max_len(SCHEMA_NAME_MAX)]
    pub name: String,
    #[max_len(SCHEMA_DESC_MAX)]
    pub description: String,
    pub created_at: i64,
}
