import { ApplicationCommandOptionType as O, PermissionFlagsBits as P, ChannelType } from "discord.js";
const user = {type:O.User,name:"user",description:"Target member",required:true};
const reason = {type:O.String,name:"reason",description:"Reason for the action",required:true,max_length:500};
const number = {type:O.Integer,name:"case",description:"Case number",required:true,min_value:1};
const duration = {type:O.String,name:"duration",description:"Duration, e.g. 2h or 7d",required:true,max_length:10};
const confirm = {type:O.Boolean,name:"confirm",description:"Explicitly confirm this action",required:true};
const text = (name:string,description:string,required=true,max_length=500)=>({type:O.String,name,description,required,max_length});
const int = (name:string,description:string,min_value:number,max_value:number,required=true)=>({type:O.Integer,name,description,required,min_value,max_value});
const sub = (name:string,description:string,options:unknown[]=[])=>({type:O.Subcommand,name,description,options});
const command = (name:string,description:string,options:unknown[]=[],permission?:bigint,dm=false)=>({
  name,description,options,contexts:dm?[0,1]:[0],integration_types:[0],
  ...(permission===undefined?{}:{default_member_permissions:permission.toString()})
});
const mod = P.ModerateMembers;
const manage = P.ManageGuild;
const ban = P.BanMembers;
const channel = {type:O.Channel,name:"channel",description:"Private staff text channel",required:true,channel_types:[ChannelType.GuildText]};
const role = {type:O.Role,name:"role",description:"Dedicated mute role",required:true};
const guildId = text("server","Server ID (required in direct messages)",false,20);
const page = int("page","Page number",1,1000,false);
const severity = {type:O.Integer,name:"points",description:"Warning points",required:false,min_value:1,max_value:10};
const category = {type:O.String,name:"category",description:"Log category",required:false,choices:["moderation","ban","tempban","kick","warn","verbalwarn","timeout","mute","purge","case","appeal","config"].map(value=>({name:value,value}))};
export const commands = [
  command("ban","Permanently ban a member",[user,reason,confirm],ban),
  command("tempban","Temporarily ban a member",[user,duration,reason,confirm],ban),
  command("unban","Remove an existing ban",[text("user_id","Discord user ID",true,20),reason,confirm],ban),
  command("kick","Kick a member",[user,reason,confirm],P.KickMembers),
  command("softban","Ban then unban a member to remove recent messages",[user,int("days","Days of recent messages to delete",1,7),reason,confirm],ban),
  command("timeout","Temporarily restrict a member",[user,duration,reason],mod),
  command("untimeout","Remove a member timeout",[user,reason],mod),
  command("mute","Apply the configured mute role",[user,reason],P.ManageRoles),
  command("unmute","Remove the configured mute role",[user,reason],P.ManageRoles),
  command("warn","Issue a formal warning",[user,reason,severity],mod),
  command("verbalwarn","Record a verbal warning",[user,reason],mod),
  command("unwarn","Revoke an active warning",[number,reason],mod),
  command("warnings","List warnings and active points",[user,page],mod),
  command("history","View recent moderation cases",[user,page],mod),
  command("discipline","View warning points and case counts",[user,page],mod),
  command("myhistory","View your own recent sanctions",[page],undefined),
  command("case","Manage moderation cases",[
    sub("view","View a case",[number]),sub("list","List recent cases",[page]),sub("review","List cases needing manual review",[page]),
    sub("search","Find cases by user",[user,page]),sub("reason","Amend a reason",[number,reason]),
    sub("revoke","Revoke a supported active sanction",[number,reason,confirm]),
    sub("events","View the case audit history",[number])
  ],mod),
  command("evidence","Manage case evidence links",[
    sub("add","Attach a case-specific HTTPS link",[number,text("url","HTTPS evidence link",true,1000),text("label","Description")]),
    sub("view","View active evidence",[number]),
    sub("remove","Remove an evidence link",[number,text("id","Evidence ID",true,100)])
  ],mod),
  command("note","Manage private staff notes",[
    sub("add","Add a private note",[user,text("body","Private note")]),
    sub("list","List private notes",[user]),
    sub("remove","Remove a private note",[text("id","Note ID",true,100)])
  ],mod),
  command("appeal","Submit or review a punishment appeal",[
    sub("submit","Appeal your own case",[number,text("statement","Explain your appeal",true,1000),guildId]),
    sub("status","View your appeal",[text("id","Appeal ID",true,100),guildId]),
    sub("withdraw","Withdraw your appeal",[text("id","Appeal ID",true,100),guildId]),
    sub("list","List pending appeals"),
    sub("review","Assign an appeal to yourself",[text("id","Appeal ID",true,100)]),
    sub("accept","Accept an appeal; reversal is a separate action",[text("id","Appeal ID",true,100),reason]),
    sub("deny","Deny an appeal",[text("id","Appeal ID",true,100),reason])
  ],undefined,true),
  command("purge","Remove recent messages",[
    sub("all","Delete recent messages",[int("count","Maximum messages to inspect",1,100),confirm]),
    sub("user","Delete recent messages by a user",[user,int("count","Maximum messages to inspect",1,100),confirm]),
    sub("bots","Delete recent bot messages",[int("count","Maximum messages to inspect",1,100),confirm]),
    sub("images","Delete recent messages with image attachments",[int("count","Maximum messages to inspect",1,100),confirm])
  ],P.ManageMessages),
  command("slowmode","Set channel slowmode",[int("seconds","Seconds between messages",0,21600)],P.ManageChannels),
  command("voice","Moderate a connected voice member",[
    sub("mute","Server mute a voice member",[user,reason]),
    sub("unmute","Remove voice mute",[user,reason]),
    sub("disconnect","Disconnect a voice member",[user,reason])
  ],undefined),
  command("setup","Show initial server setup steps",[],manage),
  command("config","Configure Verdict",[
    sub("logs","Set a private log channel",[channel,category]),
    sub("mute","Set the dedicated mute role",[role]),
    sub("warnings","Set default warning expiry",[int("days","Days until warnings expire; 0 means no expiry",0,365)]),
    sub("rules","Set a rules link or short text",[text("content","Rules link or text",true,1000)]),
    sub("language","Set notification language",[ {type:O.String,name:"locale",description:"Language",required:true,choices:[{name:"English",value:"en"},{name:"Español",value:"es"}]} ]),
    sub("view","View current configuration")
  ],manage),
  command("stats","View aggregate moderation statistics",[
    sub("server","Server case statistics"),sub("user","Member case statistics",[user]),sub("moderator","Moderator action statistics",[user])
  ],mod),
  command("help","List available commands",[],undefined,true),
  command("faq","Frequently asked questions",[],undefined,true),
  command("botinfo","About Verdict and open-source credits",[],undefined,true),
  command("ping","Check gateway latency",[],undefined,true),
  command("uptime","Show process uptime",[],undefined,true),
  command("rules","Show configured server rules"),
  command("privacy","Read the privacy design",[],undefined,true),
  command("terms","Read the draft terms",[],undefined,true),
  command("changelog","View project changelog",[],undefined,true),
  command("support","Find project support",[],undefined,true),
  command("reportbug","Find the bug report page",[],undefined,true),
  command("suggest","Suggest a feature",[],undefined,true)
];
