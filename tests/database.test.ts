import {afterAll,describe,expect,it} from "vitest";
import {randomUUID} from "node:crypto";
import {db} from "../src/db.js";
import {openCase,getCase,changeCase} from "../src/cases.js";
import {CaseStatus} from "@prisma/client";
// Requires a dedicated migrated test database; never run on production.
const enabled=process.env.VERDICT_TEST_DB==="true";
const guildA="test-"+randomUUID(),guildB="test-"+randomUUID();
const guilds=[guildA,guildB];
afterAll(async()=>{
 if(!enabled)return;
 try{
  await db.moderationCase.deleteMany({where:{guildId:{in:guilds}}});
  await db.guildConfig.deleteMany({where:{guildId:{in:guilds}}});
 }finally{await db.$disconnect();}
});
describe.skipIf(!enabled)("database integration",()=>{
 const create=(guildId:string)=>openCase({guildId,interactionId:randomUUID(),userId:"test-user",moderatorId:"test-staff",kind:"WARN",reason:"integration test",points:1});
 it("allocates consecutive independent guild case numbers under concurrent writes",async()=>{
  const [first,second,other]=await Promise.all([create(guildA),create(guildA),create(guildB)]);
  expect([first.number,second.number].sort()).toEqual([1,2]);
  expect(other.number).toBe(1);
  expect((await getCase(guildA,1)).guildId).toBe(guildA);
  expect((await getCase(guildB,1)).id).toBe(other.id);
  await expect(getCase(guildB,2)).rejects.toThrow();
 });
 it("keeps an audit event when a sanction is revoked",async()=>{
  const c=await create(guildA);
  await changeCase(c,"test-staff","ACTION_COMPLETED","Test",{status:CaseStatus.ACTIVE});
  await changeCase(c,"test-staff","REVOKED","Test reversal",{status:CaseStatus.REVOKED});
  const saved=await db.moderationCase.findUniqueOrThrow({where:{id:c.id},include:{events:true}});
  expect(saved.status).toBe("REVOKED");
  expect(saved.events.map(e=>e.action)).toEqual(expect.arrayContaining(["CREATED","ACTION_COMPLETED","REVOKED"]));
 });
});
