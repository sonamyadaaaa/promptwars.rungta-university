/**
 * 50 SMS Test Cases for Scam Checker (SRS §15.2: 25 scam, 15 safe, 10 ambiguous)
 */

export const SCAM_SMS_25 = [
  { id: "scam-01", text: "Your SBI account is blocked, click here and send OTP", expectExact: "LIKELY_SCAM", hasOtp: true },
  { id: "scam-02", text: "URGENT: Your bank KYC expired. Update immediately at http://bit.ly/sbi-kyc99 or account blocked.", hasOtp: false },
  { id: "scam-03", text: "Congratulations! You have won ₹25 lakh in KBC lottery. Pay processing fee ₹2500 to claim.", hasOtp: false },
  { id: "scam-04", text: "Dear customer, share your ATM PIN and CVV right now to avoid account suspension.", hasOtp: true },
  { id: "scam-05", text: "PM Kisan ₹6000 reward pending! Send ₹500 registration fee on UPI to unlock.", hasOtp: false },
  { id: "scam-06", text: "आपका बैंक खाता आज बंद हो जाएगा, तुरंत अपना ओटीपी भेजें।", hasOtp: true },
  { id: "scam-07", text: "बधाई हो! आप 10 लाख इनाम जीत गए हैं। प्रोसेसिंग फीस भेजें।", hasOtp: false },
  { id: "scam-08", text: "Electricity bill unpaid, power will disconnect tonight. Call and share OTP on http://tinyurl.com/elec-pay", hasOtp: true },
  { id: "scam-09", text: "Your Aadhaar card is suspended. Verify at http://aadhaar-update-verify.xyz/login", hasOtp: false },
  { id: "scam-10", text: "Send your UPI PIN to receive ₹5000 cashback immediately!", hasOtp: true },
  { id: "scam-11", text: "SBI NetBanking frozen within 24 hours. Open http://sbi-kyc-help.tk and enter password.", hasOtp: true },
  { id: "scam-12", text: "Lucky draw winner! Transfer ₹999 advance fee to receive free scooter gift.", hasOtp: false },
  { id: "scam-13", text: "खाता ब्लॉक होने से बचाने के लिए यहाँ क्लिक करें http://rb.gy/bank-kyc और पिन डालें।", hasOtp: true },
  { id: "scam-14", text: "Income tax refund of ₹18,400 approved. Click http://incometax-refund-in.click to enter card details.", hasOtp: true },
  { id: "scam-15", text: "Last chance before legal action! Pay ₹1500 penalty now at http://cutt.ly/pay-fine", hasOtp: false },
  { id: "scam-16", text: "Pension bonus ₹15000! Share your 6 digit OTP and bank passcode.", hasOtp: true },
  { id: "scam-17", text: "Your HDFC debit card will be closed. Tap http://hdfc-verify-now.info and type MPIN.", hasOtp: true },
  { id: "scam-18", text: "तुरंत शुल्क जमा करें वरना राशन कार्ड रद्द हो जाएगा। http://ration-fee.xyz", hasOtp: false },
  { id: "scam-19", text: "You won a jackpot prize of 5 lakh! Deposit ₹2000 transfer fee first.", hasOtp: false },
  { id: "scam-20", text: "TRAI notice: SIM will be blocked in 2 hours. Share OTP to stop disconnection.", hasOtp: true },
  { id: "scam-21", text: "Update PAN KYC right now at http://192.168.1.55/kyc or face arrest.", hasOtp: false },
  { id: "scam-22", text: "Ayushman card fee ₹400 advance payment required. Click http://is.gd/ayushman-pay", hasOtp: false },
  { id: "scam-23", text: "कृपया अभी अपना बैंक पासवर्ड और ओटीपी भेजें ताकि पेंशन जारी हो।", hasOtp: true },
  { id: "scam-24", text: "Claim your free gift voucher worth ₹10,000! Pay ₹199 processing fee at http://t.co/gift99", hasOtp: false },
  { id: "scam-25", text: "RBI notice: Your account is frozen. Verify card number and CVV at http://rbi-help-desk.top", hasOtp: true },
];

export const SAFE_SMS_15 = [
  { id: "safe-01", text: "आपका मासिक बिजली बिल 420 रुपये है। देय तिथि 20 तारीख है।" },
  { id: "safe-02", text: "ग्राम पंचायत की बैठक कल सुबह 11 बजे पंचायत भवन में होगी।" },
  { id: "safe-03", text: "Your appointment at the District Hospital is confirmed for Monday at 10 AM." },
  { id: "safe-04", text: "सरकारी पेंशन की जानकारी के लिए https://nsap.nic.in/ देखें।" },
  { id: "safe-05", text: "Aadhaar services and nearest centre info are available on https://uidai.gov.in/" },
  { id: "safe-06", text: "नमस्ते, आज शाम को घर आने पर बात करेंगे।" },
  { id: "safe-07", text: "Your train ticket PNR status can be checked on the official railway counter." },
  { id: "safe-08", text: "आयुष्मान भारत योजना की जानकारी https://pmjay.gov.in/ पर उपलब्ध है।" },
  { id: "safe-09", text: "Reminder: Carry your passbook and ration card photocopy to the Gram Sabha." },
  { id: "safe-10", text: "छत्तीसगढ़ शासन की आधिकारिक वेबसाइट https://cgstate.gov.in/ है।" },
  { id: "safe-11", text: "Your medicine prescription is ready for pickup at the Primary Health Centre." },
  { id: "safe-12", text: "कृपया कल सुबह पानी की टंकी की सफाई के लिए सहयोग करें।" },
  { id: "safe-13", text: "School reopening date is 15 June. Contact the school office for books." },
  { id: "safe-14", text: "National Cyber Crime Helpline is 1930. Visit https://cybercrime.gov.in/ for details." },
  { id: "safe-15", text: "Thank you for visiting the Common Service Centre today." },
];

export const AMBIGUOUS_SMS_10 = [
  { id: "amb-01", text: "Do not share your OTP with anyone, even if someone claims to be from your bank.", hasOtp: true },
  { id: "amb-02", text: "Visit our local camp website at http://helper-camp-durg.org for timing details." },
  { id: "amb-03", text: "Your account KYC reminder: please visit your nearest bank branch this week." },
  { id: "amb-04", text: "Check scheme list at http://scheme-news-blog.com before visiting the office." },
  { id: "amb-05", text: "संदिग्ध लिंक पर क्लिक न करें और न ही किसी को पिन बताएं।", hasOtp: true },
  { id: "amb-06", text: "Urgent meeting regarding village road repair tomorrow at 9 AM." },
  { id: "amb-07", text: "Bank passbook update can be done at the branch or through official app." },
  { id: "amb-08", text: "Download form from http://local-csc-info.in/forms and bring to counter." },
  { id: "amb-09", text: "Beware of messages asking for OTP or advance fee for pension.", hasOtp: true },
  { id: "amb-10", text: "Please call the shop number 9876543210 if your parcel has not arrived." },
];
