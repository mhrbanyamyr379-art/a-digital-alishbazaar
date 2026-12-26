export const REPORT_REASONS = ["scam", "fake", "duplicate", "incorrect", "prohibited", "other"] as const;
export const FLAG_REASONS = ["zero_price", "unusual_price", "duplicate_title", "duplicate_photo", "multiple_reports", "suspicious_content", "suspicious_contact"] as const;
export type FlagReason = typeof FLAG_REASONS[number];
export function moderationSignals(input: { price: number; negotiable: boolean; duplicateTitle: boolean; duplicatePhoto: boolean; reports: number; referenceCount: number; medianPrice: number | null; title: string; description: string; contact: string }) {
  const flags: FlagReason[] = [];
  if (!input.negotiable && input.price === 0) flags.push("zero_price");
  if (!input.negotiable && input.price > 0 && input.referenceCount >= 5 && input.medianPrice && (input.price < input.medianPrice / 10 || input.price > input.medianPrice * 10)) flags.push("unusual_price");
  if (input.duplicateTitle) flags.push("duplicate_title");
  if (input.duplicatePhoto) flags.push("duplicate_photo");
  if (input.reports >= 3) flags.push("multiple_reports");
  // Narrow risk indicators, not a claim that the seller or listing is fraudulent.
  if (/(?:send|share).{0,25}(?:otp|verification code|password)|(?:رمز|کد تأیید|کد تایید).{0,25}(?:بفرست|ارسال کن)|(?:پټنوم|تایید کوډ).{0,25}(?:راولېږ|ولېږ)/iu.test(`${input.title} ${input.description}`)) flags.push("suspicious_content");
  if (/(?:https?:\/\/|@)|(?:\d[\s-]*){16,}/u.test(input.contact)) flags.push("suspicious_contact");
  return flags;
}
export function ownedModerationPhoto(path: string, sellerId: string) {
  return path.startsWith(`${sellerId}/`) && /^[0-9a-f-]{36}(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)+$/.test(path);
}
export function moderationText(lang: string, key: string): string {
  const words: Record<string, [string, string, string]> = {
    review: ["گزارش‌شده و مشکوک", "راپور شوي او شکمن", "Reported and suspicious"],
    all: ["همه آگهی‌ها", "ټول اعلانونه", "All listings"],
    priority: ["اولویت بررسی", "د ارزونې لومړیتوب", "Review priority"],
    reasonSort: ["مرتب‌سازی بر اساس دلیل", "د دلیل له مخې ترتیب", "Sort by reason"],
    reasonFilter: ["همه دلایل", "ټول دلیلونه", "All reasons"],
    reports: ["گزارش کاربران", "د کاروونکو راپورونه", "User reports"],
    zero_price: ["قیمت صفر؛ ممکن است رایگان باشد", "بیه صفر؛ ښايي وړیا وي", "Zero price; may be free"],
    unusual_price: ["قیمت متفاوت از آگهی‌های مشابه", "له ورته اعلانونو سره توپیر لرونکې بیه", "Price differs from similar listings"],
    duplicate_title: ["عنوان مشابه از همین فروشنده", "د همدې پلورونکي ورته سرلیک", "Similar title from this seller"],
    duplicate_photo: ["عکس یکسان از همین فروشنده", "د همدې پلورونکي یو شان انځور", "Identical photo from this seller"],
    multiple_reports: ["چند گزارش؛ نیازمند بررسی، نه اثبات تخلف", "څو راپورونه؛ ارزونه غواړي، سرغړونه نه ثابتوي", "Multiple reports; not proof of a violation"],
    suspicious_content: ["درخواست رمز یا کد تأیید؛ نیازمند بررسی", "د پټنوم یا تایید کوډ غوښتنه؛ ارزونه غواړي", "Password or code request; needs review"],
    suspicious_contact: ["اطلاعات تماس نیازمند بررسی", "د اړیکې معلومات ارزونه غواړي", "Contact information needs review"],
    scam: ["کلاهبرداری یا فریب", "درغلي یا دوکه", "Scam or deception"],
    fake: ["آگهی جعلی یا ناموجود", "جعلي یا نشت اعلان", "Fake or unavailable listing"],
    duplicate: ["آگهی تکراری", "تکراري اعلان", "Duplicate listing"],
    incorrect: ["قیمت یا اطلاعات نادرست", "ناسمه بیه یا معلومات", "Incorrect price or information"],
    prohibited: ["کالای ممنوعه یا خلاف قوانین", "منع شوي توکي یا سرغړونه", "Prohibited item or rule violation"],
    other: ["سایر موارد", "نور موارد", "Other"],
    reportReason: ["دلیل گزارش", "د راپور دلیل", "Report reason"],
    details: ["توضیح تکمیلی (اختیاری)", "نور معلومات (اختیاري)", "Additional details (optional)"],
    duplicateReport: ["قبلاً این مورد را گزارش کرده‌اید.", "تاسو مخکې دا مورد راپور کړی.", "You have already reported this item."],
    rateLimit: ["گزارش‌های زیادی ثبت کردید؛ بعداً دوباره کوشش کنید.", "ډېر راپورونه مو ثبت کړل؛ وروسته بیا هڅه وکړئ.", "Too many reports; please try again later."],
    warning: ["ارسال هشدار رسمی", "رسمي خبرداری لېږل", "Send official warning"],
    clear: ["رفع علامت مشکوک", "د شک نښه لرې کول", "Clear reviewed flags"],
    remove: ["حذف از نمایش عمومی", "له عامه ښودنې لرې کول", "Remove from public view"],
    suspend: ["تعلیق آگهی", "اعلان ځنډول", "Suspend listing"],
    restore: ["بازگردانی آگهی", "اعلان بېرته فعالول", "Restore listing"],
    reject: ["رد آگهی", "اعلان ردول", "Reject listing"],
    history: ["سوابق اقدامات", "د کړنو تاریخچه", "Action history"],
    actionReason: ["دلیل اقدام (الزامی)", "د کړنې دلیل (اړین)", "Action reason (required)"],
    removeNote: ["آگهی پنهان می‌شود؛ اطلاعات و عکس‌ها برای بازگردانی حفظ می‌شوند.", "اعلان پټېږي؛ معلومات او انځورونه د بېرته فعالولو لپاره ساتل کېږي.", "The listing is hidden; records and photos are retained for restoration."],
    signalNote: ["این نشانه‌ها اثبات تخلف نیستند؛ انتشار خودکار متوقف نمی‌شود.", "دا نښې سرغړونه نه ثابتوي؛ خپرول نه ځنډېږي.", "Signals are not proof of a violation and do not delay publication."],
    verified: ["فروشنده تأییدشده", "تایید شوی پلورونکی", "Verified seller"],
    verify: ["تأیید فروشنده پس از بررسی واقعی", "له رښتینې ارزونې وروسته د پلورونکي تایید", "Verify seller after real review"],
    revoke: ["لغو نشان تأیید", "د تایید نښې لغوه کول", "Revoke verification"],
    realReview: ["هویت یا اطلاعات لازم را واقعاً بررسی کرده‌ام.", "هویت یا اړین معلومات مې په رښتیا ارزولي دي.", "I have actually reviewed the identity or required information."],
    disclaimer: ["این نشان تضمین معامله یا صحت تمام آگهی‌ها نیست.", "دا نښه د معاملې یا ټولو اعلانونو ضمانت نه دی.", "This badge does not guarantee transactions or every listing."],
    grantModerator: ["اعطای دسترسی ناظر", "د څارونکي لاسرسی ورکول", "Grant moderator access"],
    revokeModerator: ["لغو دسترسی ناظر", "د څارونکي لاسرسی لغوه کول", "Revoke moderator access"],
    verifiedAt: ["تاریخ تأیید", "د تایید نېټه", "Verified on"],
    revokedAt: ["تاریخ لغو", "د لغوه کولو نېټه", "Revoked on"],
  };
  return words[key]?.[lang === "en" ? 2 : lang === "ps" ? 1 : 0] ?? key;
}

/** A rejected write must never be presented as a saved report. */
export function reportFailure(error: {code?:string;message?:string}|null,lang:string,fallback:string) {
 if(!error)return null;
 if(error.code==="23505")return moderationText(lang,"duplicateReport");
 if(error.message?.includes("report rate limit"))return moderationText(lang,"rateLimit");
 return fallback;
}
