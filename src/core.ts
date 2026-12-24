export class UserError extends Error {}
export const DAY = 86_400_000;
export const MAX_TIMEOUT = 28 * DAY;
export function duration(value:string,max=365*DAY):number {
 const match=/^(\d{1,8})(m|h|d|w)$/i.exec(value.trim());
 if(!match)throw new UserError("Use a duration such as 30m, 2h, 7d or 1w.");
 const units:Record<string,number>={m:60_000,h:3_600_000,d:DAY,w:7*DAY};
 const ms=Number(match[1])*units[match[2]!.toLowerCase()]!;
 if(ms<60_000||ms>max)throw new UserError("Duration is outside the allowed range.");
 return ms;
}
export function limitText(value:string,length=1900):string{return value.length>length?value.slice(0,length-1)+"…":value;}
export function safeText(value:string):string{return value.replace(/@/g,"@\u200b").replace(/[`*_~|>]/g,"\\$&");}
export function caseMarker(guildId:string,number:number):string{return "[Verdict "+guildId+" #"+number+"]";}
export function banOwned(reason:string|null|undefined,guildId:string,number:number):boolean{return reason?.startsWith(caseMarker(guildId,number)+" ")===true;}
export function validSnowflake(value:string):boolean{return /^\d{17,20}$/.test(value);}
const tails=new Map<string,Promise<unknown>>();
export async function serial<T>(key:string,task:()=>Promise<T>):Promise<T>{
 const previous=tails.get(key)??Promise.resolve();
 const current=previous.catch(()=>undefined).then(task);
 tails.set(key,current);
 try{return await current;}finally{if(tails.get(key)===current)tails.delete(key);}
}

/** Only user-targeted actions may appear in personal histories or appeals. */
export const disciplinaryKinds=["BAN","TEMPBAN","SOFTBAN","KICK","MUTE","TIMEOUT","WARN","VERBALWARN","VOICE_MUTE","VOICE_UNMUTE","VOICE_DISCONNECT","UNBAN","UNMUTE","UNTIMEOUT"] as const;
export const appealableKinds=["BAN","TEMPBAN","SOFTBAN","KICK","MUTE","TIMEOUT","WARN","VERBALWARN","VOICE_MUTE","VOICE_DISCONNECT"] as const;
export function isAppealable(kind:string,status:string):boolean {
 return (appealableKinds as readonly string[]).includes(kind)&&["ACTIVE","COMPLETED","EXPIRED"].includes(status);
}
export function cleanReason(value:string):string {
 const result=value.trim();
 if(!result||result.length>500)throw new UserError("Enter a reason between 1 and 500 characters.");
 return result;
}
export function pageOffset(page:number,size=10):number {
 if(!Number.isInteger(page)||page<1||page>1000||!Number.isInteger(size)||size<1||size>100)throw new UserError("Invalid page.");
 return (page-1)*size;
}
export function canBulkDelete(timestamp:number,now=Date.now()):boolean {
 // Leave a small safety margin for network delays near the Discord limit.
 return Number.isFinite(timestamp)&&timestamp<=now&&now-timestamp<14*DAY-60_000;
}
