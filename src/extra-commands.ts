import {ApplicationCommandOptionType as O,PermissionFlagsBits as P} from "discord.js";
const base=(name:string,description:string,dm=false,permission?:bigint)=>({name,description,contexts:dm?[0,1]:[0],integration_types:[0],...(permission?{default_member_permissions:permission.toString()}:{} )});
export const extraCommands=[
 base("status","Show runtime and database status",true),
 base("invite","Get the bot installation link",true),
 base("serverinfo","Show server information"),
 {...base("userinfo","Show basic member information"),options:[{type:O.User,name:"user",description:"Member to look up",required:true}]},
 {...base("modinfo","Show moderator case count",false,P.ModerateMembers),options:[{type:O.User,name:"user",description:"Moderator",required:true}]}
];
