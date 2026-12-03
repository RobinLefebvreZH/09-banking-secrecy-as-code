// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.34;

import {Test} from "forge-std/Test.sol";
import {HashAnchor} from "../../contracts/HashAnchor.sol";

contract HashAnchorTest is Test {
    HashAnchor internal anchor;
    address internal owner = makeAddr("institution");
    bytes32 internal constant H = keccak256("synthetic record");

    function setUp() public {
        anchor = new HashAnchor(owner);
    }

    function test_OwnerAnchorsOnceWithTimestamp() public {
        vm.warp(1_764_590_400);
        vm.expectEmit(true, true, false, false);
        emit HashAnchor.Anchored(H, 1);
        vm.prank(owner);
        anchor.anchor(H, 1);
        assertEq(anchor.anchoredAt(H), 1_764_590_400);
        vm.prank(owner);
        vm.expectRevert(HashAnchor.AlreadyAnchored.selector);
        anchor.anchor(H, 2);
    }

    function test_RefusesOthersAndInvalidInput() public {
        vm.expectRevert(HashAnchor.OnlyOwner.selector);
        anchor.anchor(H, 1);
        vm.startPrank(owner);
        vm.expectRevert(HashAnchor.InvalidHash.selector);
        anchor.anchor(bytes32(0), 1);
        vm.expectRevert(HashAnchor.InvalidKind.selector);
        anchor.anchor(H, 3);
        vm.stopPrank();
        assertEq(anchor.anchoredAt(H), 0);
    }

    function test_ZeroOwnerRefused() public {
        vm.expectRevert(HashAnchor.OnlyOwner.selector);
        new HashAnchor(address(0));
    }
}
