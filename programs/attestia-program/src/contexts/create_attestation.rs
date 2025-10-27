use crate::{account_types::*, events::*};
use anchor_lang::prelude::*;

#[derive(Accounts)]
pub struct CreateAttestation<'info> {
    #[account(mut)]
    pub issuer: Signer<'info>,

    pub schema: Account<'info, SchemaAccount>,

    #[account(
        init,
        payer = issuer,
        space = 8 + AttestationAccount::INIT_SPACE,
        seeds = [b"attestation", issuer.key().as_ref(), schema.key().as_ref()],
        bump
    )]
    pub attestation: Account<'info, AttestationAccount>,

    pub system_program: Program<'info, System>,
}

impl<'info> CreateAttestation<'info> {
    pub fn handle(&mut self, schema_id: Pubkey, data_hash: [u8; 32]) -> Result<()> {
        let attestation = &mut self.attestation;
        attestation.issuer = self.issuer.key();
        attestation.schema = schema_id;
        attestation.data_hash = data_hash;
        attestation.created_at = Clock::get()?.unix_timestamp;
        attestation.revoked = false;

        emit!(AttestationCreated {
            issuer: self.issuer.key(),
            schema: schema_id,
            attestation: self.attestation.key(),
        });

        Ok(())
    }
}
