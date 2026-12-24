import { describe,it,expect } from "vitest";
import { duration,DAY,MAX_TIMEOUT,banOwned,caseMarker,serial,validSnowflake,safeText,cleanReason,pageOffset,canBulkDelete,isAppealable } from "../src/core.js";
describe("moderation primitives",()=>{
  it("parses bounded durations",()=>{expect(duration("2h")).toBe(7200000);expect(duration("7d")).toBe(7*DAY);expect(()=>duration("0m")).toThrow();expect(()=>duration("29d",MAX_TIMEOUT)).toThrow();expect(()=>duration("tomorrow")).toThrow();});
  it("never treats a different ban as owned",()=>{expect(banOwned(caseMarker("123",2)+" reason","123",2)).toBe(true);expect(banOwned(caseMarker("123",20)+" reason","123",2)).toBe(false);expect(banOwned(null,"123",2)).toBe(false);});
  it("validates snowflakes and neutralizes mentions",()=>{expect(validSnowflake("123456789012345678")).toBe(true);expect(validSnowflake("abc")).toBe(false);expect(safeText("@everyone")).not.toBe("@everyone");});
  it("serializes actions and recovers after failure",async()=>{const order:number[]=[];const first=serial("test",async()=>{order.push(1);await Promise.resolve();order.push(2);throw Error("test");});const second=serial("test",async()=>{order.push(3);return 4;});await expect(first).rejects.toThrow();await expect(second).resolves.toBe(4);expect(order).toEqual([1,2,3]);});
});

describe("review regressions",()=>{
 it("rejects empty and oversized reasons",()=>{expect(cleanReason("  valid  ")).toBe("valid");expect(()=>cleanReason("   ")).toThrow();expect(()=>cleanReason("x".repeat(501))).toThrow();});
 it("checks page boundaries",()=>{expect(pageOffset(1)).toBe(0);expect(pageOffset(2)).toBe(10);expect(()=>pageOffset(0)).toThrow();expect(()=>pageOffset(1001)).toThrow();});
 it("never bulk deletes messages near or beyond Discord's age limit",()=>{const now=20*DAY;expect(canBulkDelete(now-DAY,now)).toBe(true);expect(canBulkDelete(now-14*DAY,now)).toBe(false);expect(canBulkDelete(now-14*DAY+1000,now)).toBe(false);expect(canBulkDelete(now+1,now)).toBe(false);});
 it("only allows appeals against eligible user sanctions",()=>{expect(isAppealable("BAN","ACTIVE")).toBe(true);expect(isAppealable("KICK","COMPLETED")).toBe(true);expect(isAppealable("PURGE","COMPLETED")).toBe(false);expect(isAppealable("UNBAN","COMPLETED")).toBe(false);expect(isAppealable("WARN","REVIEW")).toBe(false);});
 it("does not trust undefined or cross-guild ban markers",()=>{expect(banOwned(undefined,"123",2)).toBe(false);expect(banOwned(caseMarker("124",2)+" reason","123",2)).toBe(false);});
});
