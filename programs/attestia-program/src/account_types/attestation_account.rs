use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace)]
pub struct AttestationAccount {
    pub issuer: Pubkey,
    pub schema: Pubkey,
    pub data_hash: [u8; 32],
    pub created_at: i64,
    pub revoked: bool,
}
