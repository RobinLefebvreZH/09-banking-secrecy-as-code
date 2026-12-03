// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Robin Gregory Lefebvre. See NOTICE and TERMS.md.
pragma solidity 0.8.34;

/**
 * @title HashAnchor
 * @notice Public, timestamped proof that a hash existed: the SHA-256 of an encrypted identity
 * record (kind 1) or of the head of the disclosure log (kind 2). Only hashes go on-chain, never
 * personal data. Anyone can check a hash with anchoredAt(); only the institution can anchor.
 * Not audited. Do not use with real data.
 */
contract HashAnchor {
    uint8 public constant RECORD = 1;
    uint8 public constant LOG_HEAD = 2;

    address public immutable OWNER;
    /// @notice Block timestamp at which a hash was anchored, 0 if never.
    mapping(bytes32 hash => uint64) public anchoredAt;

    event Anchored(bytes32 indexed hash, uint8 indexed kind);

    error OnlyOwner();
    error InvalidHash();
    error InvalidKind();
    error AlreadyAnchored();

    constructor(address owner) {
        if (owner == address(0)) revert OnlyOwner();
        OWNER = owner;
    }

    function anchor(bytes32 hash, uint8 kind) external {
        if (msg.sender != OWNER) revert OnlyOwner();
        if (hash == bytes32(0)) revert InvalidHash();
        if (kind != RECORD && kind != LOG_HEAD) revert InvalidKind();
        if (anchoredAt[hash] != 0) revert AlreadyAnchored();
        anchoredAt[hash] = uint64(block.timestamp);
        emit Anchored(hash, kind);
    }
}
