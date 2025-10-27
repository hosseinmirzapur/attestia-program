use anchor_lang::prelude::*;

#[error_code]
pub enum AttestiaError {
    #[msg("Schema not found")]
    SchemaNotFound,
    #[msg("Invalid Attestation")]
    InvalidAttestation,
}
