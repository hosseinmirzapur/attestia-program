import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { AttestiaProgram } from "../target/types/attestia_program"; // adjust path if your IDL name differs
import { expect } from "chai";
import crypto from "crypto";

describe("attestia (anchor 0.32.1) - integration", () => {
  // provider + program
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.AttestiaProgram as Program<AttestiaProgram>;

  // seeds constants (must match your program)
  const SCHEMA_SEED = "schema";
  const ATTESTATION_SEED = "attestation";

  // keypairs
  const authority = anchor.web3.Keypair.generate(); // will be payer / signer for create_schema
  const payer = provider.wallet.payer; // test runner wallet

  // PDAs holder
  let schemaPda: anchor.web3.PublicKey;
  let attestationPda: anchor.web3.PublicKey;

  // helper: compute sha256 buffer
  function sha256(data: Buffer | string) {
    return crypto.createHash("sha256").update(data).digest();
  }

  // fund authority so it can pay for init
  it("Airdrop to authority", async () => {
    const sig = await provider.connection.requestAirdrop(
      authority.publicKey,
      2 * anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(sig);
  });

  it("Create schema (createSchema)", async () => {
    // We'll use a fixed schema id seed (32 bytes) to derive PDA deterministically
    const schemaIdSeed = Buffer.from("my_schema_v1"); // can be any buffer; keep <= 32 ideally
    // Derive schema PDA: seeds = [b"schema", authority_pubkey, schemaIdSeed]
    [schemaPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from(SCHEMA_SEED), authority.publicKey.toBuffer(), schemaIdSeed],
      program.programId
    );

    // Call the instruction. The Rust handler we used earlier was `create_schema(name: String, description: String)`
    // so we call the typed method createSchema(name, description)
    const name = "UserProfile";
    const description = "Profile schema storing displayName, email, role";

    await program.methods
      .createSchema(name, description)
      .accounts({
        payer: schemaPda,
      })
      .signers([authority])
      .rpc();

    // Fetch and assert
    const schemaAcct = await program.account.schemaAccount.fetch(schemaPda);
    expect(schemaAcct.creator.toBase58()).to.equal(
      authority.publicKey.toBase58()
    );
    expect(schemaAcct.name).to.equal(name);
    expect(schemaAcct.description).to.equal(description);
  });

  it("Create an attestation (createAttestation)", async () => {
    // Attestation will be created by the authority (issuer) for a subject (recipient)
    const subject = anchor.web3.Keypair.generate().publicKey;

    // compute data hash (u8[32]) for the attestation
    const claim = JSON.stringify({
      displayName: "Alice",
      email: "alice@example.com",
    });
    const dataHashBuf = sha256(Buffer.from(claim));
    const dataHashArray = Array.from(dataHashBuf); // type: number[]

    // Derive attestation PDA: seeds = [b"attestation", schemaPda, issuer_pubkey] (adjust if your program uses different seed order)
    [attestationPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from(ATTESTATION_SEED),
        schemaPda.toBuffer(),
        authority.publicKey.toBuffer(),
      ],
      program.programId
    );

    // Call createAttestation(schemaPda, dataHash)
    await program.methods
      .createAttestation(schemaPda, dataHashArray)
      .accounts({
        issuer: authority.publicKey,

        // note: name 'recipient' vs 'subject' depends on your context; adjust if your CreateAttestation uses different field
        // if your context doesn't include recipient, remove it below
        schema: schemaPda,
      })
      .signers([authority])
      .rpc();

    const attAcct = await program.account.attestationAccount.fetch(
      attestationPda
    );
    expect(attAcct.issuer.toBase58()).to.equal(authority.publicKey.toBase58());
    expect(attAcct.schema.toBase58()).to.equal(schemaPda.toBase58());
    // compare stored hash bytes
    const onchainHash = Buffer.from(attAcct.dataHash as number[]); // cast number[] -> Buffer
    expect(onchainHash.equals(dataHashBuf)).to.be.true;
    expect(attAcct.revoked).to.equal(false);
  });

  it("Listen to attestationCreated event (attestationCreated)", async () => {
    // prepare a new subject and attestation
    const subject = anchor.web3.Keypair.generate().publicKey;
    const claim = JSON.stringify({
      displayName: "Bob",
      email: "bob@example.com",
    });
    const dataHashBuf = sha256(Buffer.from(claim));
    const dataHashArray = Array.from(dataHashBuf);

    const [newAttPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from(ATTESTATION_SEED),
        schemaPda.toBuffer(),
        authority.publicKey.toBuffer(),
        subject.toBuffer(),
      ],
      program.programId
    ).slice(0, 1); // If you added subject in seeds adjust accordingly in your real program

    // listener - note: event name in TS is camelCase
    const listener = await program.addEventListener(
      "attestationCreated",
      (event: any, slot) => {
        // event fields depend on your Rust event struct
        expect(event.issuer.toBase58()).to.equal(
          authority.publicKey.toBase58()
        );
        // we won't assert schema equality generically because event field names vary; adjust as needed
      }
    );

    // create the attestation
    await program.methods
      .createAttestation(schemaPda, dataHashArray)
      .accounts({
        issuer: authority.publicKey,
        schema: schemaPda,
      })
      .signers([authority])
      .rpc();

    // remove listener
    await program.removeEventListener(listener);
  });
});
