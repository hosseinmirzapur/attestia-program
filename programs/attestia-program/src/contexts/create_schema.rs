use crate::{account_types::*, events::*};
use anchor_lang::prelude::*;

#[derive(Accounts)]
pub struct CreateSchema<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,

    #[account(
        init,
        payer = payer,
        space = 8 + SchemaAccount::INIT_SPACE,
        seeds = [b"schema", payer.key().as_ref()],
        bump
    )]
    pub schema: Account<'info, SchemaAccount>,

    pub system_program: Program<'info, System>,
}

impl<'info> CreateSchema<'info> {
    pub fn handle(&mut self, name: String, description: String) -> Result<()> {
        let schema = &mut self.schema;
        schema.creator = self.payer.key();
        schema.name = name;
        schema.description = description;
        schema.created_at = Clock::get()?.unix_timestamp;

        emit!(SchemaCreated {
            creator: self.payer.key(),
            schema: self.schema.key(),
        });

        Ok(())
    }
}
