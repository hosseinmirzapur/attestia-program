use anchor_lang::prelude::*;

#[event]
pub struct SchemaCreated {
    pub creator: Pubkey,
    pub schema: Pubkey,
}

#[event]
pub struct AttestationCreated {
    pub issuer: Pubkey,
    pub schema: Pubkey,
    pub attestation: Pubkey,
}
