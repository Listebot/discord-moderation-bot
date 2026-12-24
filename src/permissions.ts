import { ChatInputCommandInteraction, GuildMember, PermissionFlagsBits as P, type PermissionResolvable } from "discord.js";
import { UserError } from "./core.js";
export function requirePermission(i: ChatInputCommandInteraction, permission: PermissionResolvable) {
  if (!i.inCachedGuild() || !i.memberPermissions?.has(permission)) throw new UserError("You do not have permission for this action.");
}
export async function targetMember(i: ChatInputCommandInteraction, id: string, permission: PermissionResolvable, requireBotPermission=true): Promise<GuildMember> {
  requirePermission(i,permission);
  if (!i.inCachedGuild()) throw new UserError("This action requires a server.");
  const guild = i.guild;
  const target = await guild.members.fetch({user:id,force:true});
  const actor = await guild.members.fetch({user:i.user.id,force:true});
  const bot = await guild.members.fetchMe({force:true});
  if (!actor.permissions.has(permission)) throw new UserError("Your current permissions do not allow this action.");
  if (requireBotPermission && !bot.permissions.has(permission)) throw new UserError("The bot is missing a required permission.");
  if (target.id===guild.ownerId || target.id===actor.id || target.id===bot.id)
    throw new UserError("You cannot moderate this member.");
  if (actor.id!==guild.ownerId && actor.roles.highest.comparePositionTo(target.roles.highest)<=0)
    throw new UserError("Your highest role must be above the target.");
  if (bot.roles.highest.comparePositionTo(target.roles.highest)<=0)
    throw new UserError("The bot's highest role must be above the target.");
  return target;
}
export const Permissions = P;

/** Recheck guild permission after an interaction has waited in a queue. */
export async function requireFreshPermission(i:ChatInputCommandInteraction,permission:PermissionResolvable) {
 requirePermission(i,permission);
 if(!i.inCachedGuild())throw new UserError("This action requires a server.");
 const member=await i.guild.members.fetch({user:i.user.id,force:true});
 if(!member.permissions.has(permission))throw new UserError("Your current permissions do not allow this action.");
 return member;
}
