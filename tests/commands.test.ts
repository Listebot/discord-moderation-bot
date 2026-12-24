import {describe,it,expect} from "vitest";
import {commands} from "../src/commands.js";
import {extraCommands} from "../src/extra-commands.js";
type Option={name:string;description:string;type:number;required?:boolean;options?:Option[]};
function checkOptions(options:Option[]){
 expect(options.length).toBeLessThanOrEqual(25);
 expect(new Set(options.map(o=>o.name)).size).toBe(options.length);
 let optional=false;
 for(const o of options){
  expect(o.name).toMatch(/^[a-z0-9_-]{1,32}$/);
  expect(o.description.length).toBeGreaterThan(0);
  expect(o.description.length).toBeLessThanOrEqual(100);
  if(o.type===1||o.type===2){checkOptions(o.options??[]);continue;}
  if(!o.required)optional=true;
  if(o.required)expect(optional).toBe(false);
 }
}
describe("Discord registration definitions",()=>{
 const all=[...commands,...extraCommands];
 it("uses unique valid command names and descriptions",()=>{
  expect(all.length).toBeLessThanOrEqual(100);
  expect(new Set(all.map(c=>c.name)).size).toBe(all.length);
  for(const c of all){expect(c.name).toMatch(/^[a-z0-9_-]{1,32}$/);expect(c.description.length).toBeGreaterThan(0);expect(c.description.length).toBeLessThanOrEqual(100);if("options" in c)checkOptions(c.options as Option[]);}
 });
 it("keeps privileged commands out of DMs",()=>{
  for(const c of all){if("default_member_permissions" in c&&c.default_member_permissions!==undefined)expect(c.contexts).toEqual([0]);}
 });
});
