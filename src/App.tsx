import { createContext, useContext, useEffect, useState } from "react";
import { AdminInsights } from "./AdminInsights";
import { supabase, supabaseConfigured } from "./lib/supabase";

const authEmailForUsername = (username: string) => { const value = username.trim().toLowerCase(); return value.includes("@") ? value : value + "@accounts.abacus.invalid"; };
const authEmailForGuardianIdentifier = (identifier: string) => {
  const value = identifier.trim().toLowerCase();
  const username = value.includes("@") ? value.slice(0, value.indexOf("@")) : value;
  return username + "@accounts.abacus.invalid";
};

type Language = "en" | "ta" | "hi" | "te" | "kn" | "ml";
const translations: Record<Language, Record<string, string>> = {
  en: { overview:"Overview", register:"Registration", schedule:"Competition", exam:"Exam room", account:"Participant sign in", admin:"Admin / Staff sign in", help:"Help & rules", online:"Online competition portal", explore:"Explore registration", how:"How the challenge works", headline1:"Think faster.", headline2:"Calculate smarter.", intro:"An international-standard online Soroban championship format. Open to participants in India only, with Indian mobile registration, INR fees and IST schedules.", brand:"VATTAMS INTERNATIONAL ABACUS COMPETITION", fullName:"Full name", whatsapp:"WhatsApp number", accountType:"Account type", refreshPending:"Refresh pending list", approveGenerate:"Approve & generate credentials", reject:"Reject", generateCredentials:"Generate username & password", competitionSlug:"Competition slug", competitionTitleLabel:"Competition title", descriptionLabel:"Description", rulesVersionLabel:"Rules version", ageCutoffLabel:"Age cutoff date", registrationOpensLabel:"Registration opens (with timezone)", registrationClosesLabel:"Registration closes (with timezone)", competitionStartsLabel:"Competition starts (with timezone)", competitionEndsLabel:"Competition ends (with timezone)", durationLabel:"Default duration (seconds)", ageGroupsLabel:"Age groups JSON", saveDraft:"Save draft configuration", loadStudents:"Load approved students", chooseStudent:"Choose student", batchLabel:"Competition batch", saveBatch:"Save student batch", loadEnquiries:"Load registration enquiries", upiReview:"UPI payments · Admin verification", loadPayments:"Load pending payments", verifyPayment:"Verify payment", eligibilityReview:"Eligibility review", registrationId:"Registration ID", decision:"Decision", reviewNote:"Review note", submitDecision:"Submit eligibility decision", setupSecret:"One-time setup secret", adminUsername:"Admin username", adminPassword:"Admin password (12+ characters)", viewAccounts:"View / Refresh all user accounts", saveContact:"Save name & WhatsApp", resetPassword:"Reset password", noPayments:"No pending payments.", noEnquiries:"No enquiries received yet.", registrationUuid:"Registration UUID" },
  ta: { overview:"முகப்பு", register:"பதிவு", schedule:"போட்டி விவரங்கள்", exam:"தேர்வு அறை", account:"பங்கேற்பாளர் உள்நுழைவு", admin:"நிர்வாகி / பணியாளர் உள்நுழைவு", help:"உதவி & விதிகள்", online:"ஆன்லைன் போட்டி தளம்", explore:"பதிவு செய்ய", how:"போட்டி முறை", headline1:"வேகமாக சிந்தியுங்கள்.", headline2:"சிறப்பாக கணக்கிடுங்கள்.", intro:"சர்வதேச தரத்திலான ஆன்லைன் சொரோபன் போட்டி. இந்தியாவில் உள்ளவர்கள் மட்டுமே பங்கேற்கலாம். இந்திய மொபைல் எண், ரூபாய் கட்டணம் மற்றும் IST நேரங்கள் பயன்படுத்தப்படும்.", brand:"வட்டம்ஸ் சர்வதேச அபாகஸ் போட்டி", fullName:"முழுப் பெயர்", whatsapp:"WhatsApp எண்", accountType:"கணக்கு வகை", refreshPending:"நிலுவைப் பட்டியலைப் புதுப்பி", approveGenerate:"ஒப்புதல் அளித்து உள்நுழைவு விவரங்களை உருவாக்கு", reject:"நிராகரி", generateCredentials:"பயனர் பெயர் மற்றும் கடவுச்சொல் உருவாக்கு", competitionSlug:"போட்டி அடையாளப் பெயர்", competitionTitleLabel:"போட்டித் தலைப்பு", descriptionLabel:"விளக்கம்", rulesVersionLabel:"விதிகள் பதிப்பு", ageCutoffLabel:"வயது கணக்கீட்டு கடைசி தேதி", registrationOpensLabel:"பதிவு தொடங்கும் நேரம் (நேர மண்டலத்துடன்)", registrationClosesLabel:"பதிவு முடியும் நேரம் (நேர மண்டலத்துடன்)", competitionStartsLabel:"போட்டி தொடங்கும் நேரம்", competitionEndsLabel:"போட்டி முடியும் நேரம்", durationLabel:"இயல்புநிலை நேரம் (விநாடிகள்)", ageGroupsLabel:"வயது பிரிவுகள் JSON", saveDraft:"வரைவு அமைப்பைச் சேமி", loadStudents:"ஒப்புதல் பெற்ற மாணவர்களை ஏற்று", chooseStudent:"மாணவரைத் தேர்வு செய்", batchLabel:"போட்டி பேட்ச்", saveBatch:"மாணவர் பேட்சைச் சேமி", loadEnquiries:"பதிவு விசாரணைகளை ஏற்று", upiReview:"UPI கட்டணங்கள் · நிர்வாகச் சரிபார்ப்பு", loadPayments:"நிலுவைக் கட்டணங்களை ஏற்று", verifyPayment:"கட்டணத்தைச் சரிபார்", eligibilityReview:"தகுதி சரிபார்ப்பு", registrationId:"பதிவு எண்", decision:"முடிவு", reviewNote:"சரிபார்ப்பு குறிப்பு", submitDecision:"தகுதி முடிவைச் சமர்ப்பி", setupSecret:"ஒருமுறை பயன்பாட்டு ரகசியக் குறியீடு", adminUsername:"நிர்வாகி பயனர் பெயர்", adminPassword:"நிர்வாகி கடவுச்சொல் (12+ எழுத்துகள்)", viewAccounts:"அனைத்து கணக்குகளையும் காண் / புதுப்பி", saveContact:"பெயர் மற்றும் WhatsApp சேமி", resetPassword:"கடவுச்சொல்லை மீட்டமை", noPayments:"நிலுவைக் கட்டணங்கள் இல்லை.", noEnquiries:"இதுவரை விசாரணைகள் வரவில்லை.", registrationUuid:"பதிவு UUID" },
  hi: { overview:"मुखपृष्ठ", register:"पंजीकरण", schedule:"प्रतियोगिता", exam:"परीक्षा कक्ष", account:"प्रतिभागी लॉगिन", admin:"व्यवस्थापक / स्टाफ लॉगिन", help:"सहायता और नियम", online:"ऑनलाइन प्रतियोगिता पोर्टल", explore:"पंजीकरण देखें", how:"प्रतियोगिता कैसे काम करती है", headline1:"तेज़ सोचें।", headline2:"बेहतर गणना करें।", intro:"अंतरराष्ट्रीय मानकों वाली ऑनलाइन सोरोबान प्रतियोगिता। केवल भारत में रहने वाले प्रतिभागियों के लिए। भारतीय मोबाइल नंबर, INR शुल्क और IST समय लागू हैं।", brand:"वट्टम्स अंतरराष्ट्रीय अबेकस प्रतियोगिता", fullName:"पूरा नाम", whatsapp:"WhatsApp नंबर", accountType:"खाता प्रकार", refreshPending:"लंबित सूची रीफ़्रेश करें", approveGenerate:"अनुमोदित करें और लॉगिन विवरण बनाएँ", reject:"अस्वीकार करें", generateCredentials:"यूज़रनेम और पासवर्ड बनाएँ", competitionSlug:"प्रतियोगिता स्लग", competitionTitleLabel:"प्रतियोगिता शीर्षक", descriptionLabel:"विवरण", rulesVersionLabel:"नियम संस्करण", ageCutoffLabel:"आयु कटऑफ तारीख", registrationOpensLabel:"पंजीकरण शुरू (समय क्षेत्र सहित)", registrationClosesLabel:"पंजीकरण समाप्त (समय क्षेत्र सहित)", competitionStartsLabel:"प्रतियोगिता शुरू", competitionEndsLabel:"प्रतियोगिता समाप्त", durationLabel:"डिफ़ॉल्ट अवधि (सेकंड)", ageGroupsLabel:"आयु समूह JSON", saveDraft:"ड्राफ्ट सेटिंग सहेजें", loadStudents:"स्वीकृत छात्र लोड करें", chooseStudent:"छात्र चुनें", batchLabel:"प्रतियोगिता बैच", saveBatch:"छात्र बैच सहेजें", loadEnquiries:"पंजीकरण पूछताछ लोड करें", upiReview:"UPI भुगतान · एडमिन सत्यापन", loadPayments:"लंबित भुगतान लोड करें", verifyPayment:"भुगतान सत्यापित करें", eligibilityReview:"पात्रता समीक्षा", registrationId:"पंजीकरण ID", decision:"निर्णय", reviewNote:"समीक्षा टिप्पणी", submitDecision:"पात्रता निर्णय जमा करें", setupSecret:"एक बार उपयोग होने वाला सीक्रेट", adminUsername:"एडमिन यूज़रनेम", adminPassword:"एडमिन पासवर्ड (12+ अक्षर)", viewAccounts:"सभी खाते देखें / रीफ़्रेश करें", saveContact:"नाम और WhatsApp सहेजें", resetPassword:"पासवर्ड रीसेट करें", noPayments:"कोई लंबित भुगतान नहीं।", noEnquiries:"अभी कोई पूछताछ नहीं मिली।", registrationUuid:"पंजीकरण UUID" },
  te: { overview:"ముఖపుటం", register:"నమోదు", schedule:"పోటీ", exam:"పరీక్ష గది", account:"పాల్గొనేవారి లాగిన్", admin:"అడ్మిన్ / సిబ్బంది లాగిన్", help:"సహాయం & నియమాలు", online:"ఆన్‌లైన్ పోటీ పోర్టల్", explore:"నమోదు వివరాలు", how:"పోటీ విధానం", headline1:"వేగంగా ఆలోచించండి.", headline2:"మెరుగ్గా లెక్కించండి.", intro:"అంతర్జాతీయ ప్రమాణాలతో ఆన్‌లైన్ సోరోబన్ పోటీ. భారతదేశంలో ఉన్నవారు మాత్రమే పాల్గొనవచ్చు. భారతీయ మొబైల్ నంబర్, INR ఫీజులు, IST సమయాలు వర్తిస్తాయి.", brand:"వట్టమ్స్ అంతర్జాతీయ అబాకస్ పోటీ", fullName:"పూర్తి పేరు", whatsapp:"WhatsApp నంబర్", accountType:"ఖాతా రకం", refreshPending:"పెండింగ్ జాబితాను రిఫ్రెష్ చేయండి", approveGenerate:"ఆమోదించి లాగిన్ వివరాలు సృష్టించండి", reject:"తిరస్కరించండి", generateCredentials:"యూజర్‌నేమ్ మరియు పాస్‌వర్డ్ సృష్టించండి", competitionSlug:"పోటీ స్లగ్", competitionTitleLabel:"పోటీ శీర్షిక", descriptionLabel:"వివరణ", rulesVersionLabel:"నియమాల వెర్షన్", ageCutoffLabel:"వయస్సు కటాఫ్ తేదీ", registrationOpensLabel:"నమోదు ప్రారంభం (టైమ్‌జోన్‌తో)", registrationClosesLabel:"నమోదు ముగింపు (టైమ్‌జోన్‌తో)", competitionStartsLabel:"పోటీ ప్రారంభం", competitionEndsLabel:"పోటీ ముగింపు", durationLabel:"డిఫాల్ట్ వ్యవధి (సెకన్లు)", ageGroupsLabel:"వయస్సు సమూహాల JSON", saveDraft:"డ్రాఫ్ట్ సెట్టింగ్‌లను సేవ్ చేయండి", loadStudents:"ఆమోదించిన విద్యార్థులను లోడ్ చేయండి", chooseStudent:"విద్యార్థిని ఎంచుకోండి", batchLabel:"పోటీ బ్యాచ్", saveBatch:"విద్యార్థి బ్యాచ్‌ను సేవ్ చేయండి", loadEnquiries:"నమోదు విచారణలను లోడ్ చేయండి", upiReview:"UPI చెల్లింపులు · అడ్మిన్ ధృవీకరణ", loadPayments:"పెండింగ్ చెల్లింపులను లోడ్ చేయండి", verifyPayment:"చెల్లింపును ధృవీకరించండి", eligibilityReview:"అర్హత సమీక్ష", registrationId:"నమోదు ID", decision:"నిర్ణయం", reviewNote:"సమీక్ష గమనిక", submitDecision:"అర్హత నిర్ణయాన్ని సమర్పించండి", setupSecret:"ఒకసారి మాత్రమే ఉపయోగించే రహస్యం", adminUsername:"అడ్మిన్ వినియోగదారు పేరు", adminPassword:"అడ్మిన్ పాస్‌వర్డ్ (12+ అక్షరాలు)", viewAccounts:"అన్ని ఖాతాలను చూడండి / రిఫ్రెష్ చేయండి", saveContact:"పేరు & WhatsApp సేవ్ చేయండి", resetPassword:"పాస్‌వర్డ్ రీసెట్ చేయండి", noPayments:"పెండింగ్ చెల్లింపులు లేవు.", noEnquiries:"ఇంకా విచారణలు రాలేదు.", registrationUuid:"నమోదు UUID" },
  kn: { overview:"ಮುಖಪುಟ", register:"ನೋಂದಣಿ", schedule:"ಸ್ಪರ್ಧೆ", exam:"ಪರೀಕ್ಷಾ ಕೊಠಡಿ", account:"ಭಾಗವಹಿಸುವವರ ಲಾಗಿನ್", admin:"ನಿರ್ವಾಹಕ / ಸಿಬ್ಬಂದಿ ಲಾಗಿನ್", help:"ಸಹಾಯ ಮತ್ತು ನಿಯಮಗಳು", online:"ಆನ್‌ಲೈನ್ ಸ್ಪರ್ಧಾ ಪೋರ್ಟಲ್", explore:"ನೋಂದಣಿ ನೋಡಿ", how:"ಸ್ಪರ್ಧೆಯ ವಿಧಾನ", headline1:"ವೇಗವಾಗಿ ಯೋಚಿಸಿ.", headline2:"ಚೆನ್ನಾಗಿ ಲೆಕ್ಕ ಹಾಕಿ.", intro:"ಅಂತರರಾಷ್ಟ್ರೀಯ ಮಾನದಂಡದ ಆನ್‌ಲೈನ್ ಸೊರೊಬನ್ ಸ್ಪರ್ಧೆ. ಭಾರತದಲ್ಲಿರುವವರು ಮಾತ್ರ ಭಾಗವಹಿಸಬಹುದು. ಭಾರತೀಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ, INR ಶುಲ್ಕ ಮತ್ತು IST ಸಮಯ ಅನ್ವಯಿಸುತ್ತವೆ.", brand:"ವಟ್ಟಮ್ಸ್ ಅಂತರರಾಷ್ಟ್ರೀಯ ಅಬಾಕಸ್ ಸ್ಪರ್ಧೆ", fullName:"ಪೂರ್ಣ ಹೆಸರು", whatsapp:"WhatsApp ಸಂಖ್ಯೆ", accountType:"ಖಾತೆಯ ಪ್ರಕಾರ", refreshPending:"ಬಾಕಿ ಪಟ್ಟಿಯನ್ನು ರಿಫ್ರೆಶ್ ಮಾಡಿ", approveGenerate:"ಅನುಮೋದಿಸಿ ಲಾಗಿನ್ ವಿವರಗಳನ್ನು ರಚಿಸಿ", reject:"ತಿರಸ್ಕರಿಸಿ", generateCredentials:"ಬಳಕೆದಾರ ಹೆಸರು ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ರಚಿಸಿ", competitionSlug:"ಸ್ಪರ್ಧೆಯ ಸ್ಲಗ್", competitionTitleLabel:"ಸ್ಪರ್ಧೆಯ ಶೀರ್ಷಿಕೆ", descriptionLabel:"ವಿವರಣೆ", rulesVersionLabel:"ನಿಯಮಗಳ ಆವೃತ್ತಿ", ageCutoffLabel:"ವಯಸ್ಸಿನ ಕೊನೆಯ ದಿನಾಂಕ", registrationOpensLabel:"ನೋಂದಣಿ ಆರಂಭ (ಸಮಯ ವಲಯದೊಂದಿಗೆ)", registrationClosesLabel:"ನೋಂದಣಿ ಮುಕ್ತಾಯ (ಸಮಯ ವಲಯದೊಂದಿಗೆ)", competitionStartsLabel:"ಸ್ಪರ್ಧೆ ಆರಂಭ", competitionEndsLabel:"ಸ್ಪರ್ಧೆ ಮುಕ್ತಾಯ", durationLabel:"ಡೀಫಾಲ್ಟ್ ಅವಧಿ (ಸೆಕೆಂಡುಗಳು)", ageGroupsLabel:"ವಯಸ್ಸಿನ ಗುಂಪುಗಳ JSON", saveDraft:"ಕರಡು ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಉಳಿಸಿ", loadStudents:"ಅನುಮೋದಿತ ವಿದ್ಯಾರ್ಥಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಿ", chooseStudent:"ವಿದ್ಯಾರ್ಥಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ", batchLabel:"ಸ್ಪರ್ಧೆಯ ಬ್ಯಾಚ್", saveBatch:"ವಿದ್ಯಾರ್ಥಿ ಬ್ಯಾಚ್ ಉಳಿಸಿ", loadEnquiries:"ನೋಂದಣಿ ವಿಚಾರಣೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಿ", upiReview:"UPI ಪಾವತಿಗಳು · ನಿರ್ವಾಹಕ ಪರಿಶೀಲನೆ", loadPayments:"ಬಾಕಿ ಪಾವತಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಿ", verifyPayment:"ಪಾವತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ", eligibilityReview:"ಅರ್ಹತಾ ಪರಿಶೀಲನೆ", registrationId:"ನೋಂದಣಿ ID", decision:"ನಿರ್ಧಾರ", reviewNote:"ಪರಿಶೀಲನಾ ಟಿಪ್ಪಣಿ", submitDecision:"ಅರ್ಹತಾ ನಿರ್ಧಾರ ಸಲ್ಲಿಸಿ", setupSecret:"ಒಮ್ಮೆ ಮಾತ್ರ ಬಳಸುವ ರಹಸ್ಯ", adminUsername:"ನಿರ್ವಾಹಕರ ಬಳಕೆದಾರ ಹೆಸರು", adminPassword:"ನಿರ್ವಾಹಕರ ಪಾಸ್‌ವರ್ಡ್ (12+ ಅಕ್ಷರಗಳು)", viewAccounts:"ಎಲ್ಲಾ ಖಾತೆಗಳನ್ನು ವೀಕ್ಷಿಸಿ / ರಿಫ್ರೆಶ್ ಮಾಡಿ", saveContact:"ಹೆಸರು ಮತ್ತು WhatsApp ಉಳಿಸಿ", resetPassword:"ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸಿ", noPayments:"ಬಾಕಿ ಪಾವತಿಗಳಿಲ್ಲ.", noEnquiries:"ಇನ್ನೂ ವಿಚಾರಣೆಗಳಿಲ್ಲ.", registrationUuid:"ನೋಂದಣಿ UUID" },
  ml: { overview:"ഹോം", register:"രജിസ്ട്രേഷൻ", schedule:"മത്സരം", exam:"പരീക്ഷാ മുറി", account:"പങ്കാളിയുടെ ലോഗിൻ", admin:"അഡ്മിൻ / സ്റ്റാഫ് ലോഗിൻ", help:"സഹായം & നിയമങ്ങൾ", online:"ഓൺലൈൻ മത്സര പോർട്ടൽ", explore:"രജിസ്ട്രേഷൻ കാണുക", how:"മത്സരം എങ്ങനെ", headline1:"വേഗത്തിൽ ചിന്തിക്കുക.", headline2:"മികച്ച രീതിയിൽ കണക്കുകൂട്ടുക.", intro:"അന്താരാഷ്ട്ര നിലവാരത്തിലുള്ള ഓൺലൈൻ സോറോബൻ മത്സരം. ഇന്ത്യയിൽ താമസിക്കുന്നവർക്ക് മാത്രം പങ്കെടുക്കാം. ഇന്ത്യൻ മൊബൈൽ നമ്പർ, INR ഫീസ്, IST സമയക്രമം എന്നിവ ബാധകം.", brand:"വട്ടംസ് അന്താരാഷ്ട്ര അബാക്കസ് മത്സരം", fullName:"പൂർണ്ണനാമം", whatsapp:"WhatsApp നമ്പർ", accountType:"അക്കൗണ്ട് തരം", refreshPending:"ബാക്കിയുള്ള പട്ടിക പുതുക്കുക", approveGenerate:"അംഗീകരിച്ച് ലോഗിൻ വിവരങ്ങൾ സൃഷ്ടിക്കുക", reject:"നിരസിക്കുക", generateCredentials:"ഉപയോക്തൃനാമവും പാസ്‌വേഡും സൃഷ്ടിക്കുക", competitionSlug:"മത്സര സ്ലഗ്", competitionTitleLabel:"മത്സര ശീർഷകം", descriptionLabel:"വിവരണം", rulesVersionLabel:"നിയമങ്ങളുടെ പതിപ്പ്", ageCutoffLabel:"പ്രായപരിധി തീയതി", registrationOpensLabel:"രജിസ്ട്രേഷൻ ആരംഭം (സമയമേഖലയോടെ)", registrationClosesLabel:"രജിസ്ട്രേഷൻ അവസാനിക്കൽ (സമയമേഖലയോടെ)", competitionStartsLabel:"മത്സരം ആരംഭിക്കുന്നു", competitionEndsLabel:"മത്സരം അവസാനിക്കുന്നു", durationLabel:"സ്ഥിര ദൈർഘ്യം (സെക്കൻഡ്)", ageGroupsLabel:"പ്രായവിഭാഗങ്ങളുടെ JSON", saveDraft:"ഡ്രാഫ്റ്റ് ക്രമീകരണം സംരക്ഷിക്കുക", loadStudents:"അംഗീകരിച്ച വിദ്യാർത്ഥികളെ ലോഡ് ചെയ്യുക", chooseStudent:"വിദ്യാർത്ഥിയെ തിരഞ്ഞെടുക്കുക", batchLabel:"മത്സര ബാച്ച്", saveBatch:"വിദ്യാർത്ഥിയുടെ ബാച്ച് സംരക്ഷിക്കുക", loadEnquiries:"രജിസ്ട്രേഷൻ അന്വേഷണങ്ങൾ ലോഡ് ചെയ്യുക", upiReview:"UPI പേയ്മെന്റുകൾ · അഡ്മിൻ പരിശോധന", loadPayments:"ബാക്കിയുള്ള പേയ്മെന്റുകൾ ലോഡ് ചെയ്യുക", verifyPayment:"പേയ്മെന്റ് പരിശോധിക്കുക", eligibilityReview:"യോഗ്യതാ പരിശോധന", registrationId:"രജിസ്ട്രേഷൻ ID", decision:"തീരുമാനം", reviewNote:"പരിശോധന കുറിപ്പ്", submitDecision:"യോഗ്യതാ തീരുമാനം സമർപ്പിക്കുക", setupSecret:"ഒരിക്കൽ മാത്രം ഉപയോഗിക്കുന്ന രഹസ്യകോഡ്", adminUsername:"അഡ്മിൻ ഉപയോക്തൃനാമം", adminPassword:"അഡ്മിൻ പാസ്‌വേഡ് (12+ അക്ഷരങ്ങൾ)", viewAccounts:"എല്ലാ അക്കൗണ്ടുകളും കാണുക / പുതുക്കുക", saveContact:"പേരും WhatsApp-ഉം സംരക്ഷിക്കുക", resetPassword:"പാസ്‌വേഡ് പുനഃസജ്ജമാക്കുക", noPayments:"ബാക്കിയുള്ള പേയ്മെന്റുകളില്ല.", noEnquiries:"ഇതുവരെ അന്വേഷണങ്ങളില്ല.", registrationUuid:"രജിസ്ട്രേഷൻ UUID" }

};

const registrationTranslations: Record<Language, Record<string, string>> = {
  en: { phoneDigitsRequired:"10 digits required", validIndianMobile:"Valid Indian mobile number", digitsRemainingSuffix:" digits remaining", invalidIndianMobilePrefix:"Enter a number starting with 6, 7, 8 or 9", guardianFullNameLabel:"Guardian full name", childFullNameLabel:"Child / participant full name", childDobLabel:"Child / participant date of birth", confirmGuardianConsent:"Confirm guardian consent", guardianConsentCompleted:"Guardian consent completed successfully.", yourRegistrationProgress:"Your registration progress", guardianDetailsStep:"Guardian details", registerEyebrow:"SECURE STUDENT / GUARDIAN REGISTRATION", registerTitle:"Start your championship entry.", registerNoticeTitle:"India-only entry · Pre-booking ₹399 + registration ₹799 · Total ₹1,198", registerIntro:"This competition follows international-standard presentation and fair-play principles, but registration and participation are currently limited to people in India. An Indian 10-digit mobile number (+91) is required. Fees are collected in INR through the listed Indian UPI account; all timings are IST.", registerPayment:"Complete registration and guardian verification first. Pay the non-refundable ₹399 pre-booking amount; pay the remaining ₹799 registration fee before the Hall Ticket is issued. Total fee: ₹1,198.", registerDates:"Registration closes 9 January 2027 at 11:59 PM IST · Age cutoff 26 January 2027 · Competition: 14 February 2027.", step1:"Step 1 · Participant details", participantName:"Student / participant full name", enterName:"Enter full name", indianMobile:"Indian mobile number · 10 digits", completedAge:"Age (completed years)", participantAge:"Participant age", emailAddress:"Email address", contactConsent:"I agree that the VATTAMS competition team may contact me using these details for registration and login support.", saving:"Saving details…", saveContinue:"Save details & continue →", leadPurpose:"These details help with registration and login support. This is not a completed competition registration; no payment is taken at this step.", step2:"Step 2 · Sign in", savedSecurely:"Your contact details are saved securely. If login does not work, the competition team can use them to help.", continueSignIn:"Continue to participant / guardian sign in →", enquiryRef:"Enquiry reference", signedInAs:"Step 2 · Signed in as", chooseStep:"Choose the correct step for this account.", studentRequest:"Student request", guardianConsent:"Guardian consent", competitionCode:"Competition code", officialCode:"Official competition code", guardianEmail:"Parent / guardian email", creatingRequest:"Creating secure request…", createRequest:"Create guardian consent request", requestPurpose:"This step stores only the student account reference and guardian email. It does not collect the participant name or date of birth. The request expires after 24 hours; the guardian enters participant details after signing in separately and reviewing consent.", requestRef:"Student request reference", pasteUuid:"Paste the request UUID shared by the student", participantNameLabel:"Participant name", entryName:"Name as it should appear on the entry", dob:"Participant date of birth", guardianDeclaration:"I am the parent / legal guardian using the verified email in this request. I have reviewed the consent summary and authorise processing of the participant details submitted for this competition.", confirmingConsent:"Confirming consent…", confirmConsent:"Confirm guardian consent", consentSummary:"Guardian consent summary", consentSummaryText:"I confirm that I am the parent or legal guardian of this participant. I authorise VATTAMS International Abacus Competition to process the submitted details for registration, age eligibility review, participant support and competition administration under the published rules and privacy notice.", consentVersion:"Consent / rules version", serverVersion:"Version is checked by the server", guardianEmailMatch:"Your signed-in email must exactly match the guardian email on the request. The full privacy notice and final consent wording must be published before public registration opens. Confirmation submits the entry for eligibility review; it does not grant exam access.", allPaymentsVerified:"All competition payments are verified. Hall Ticket release will be handled by the competition team.", eligibilityWaiting:"Pre-booking payment is verified. Balance payment will unlock after eligibility approval.", paymentUnderReview:"Payment reference is awaiting admin verification.", refreshStatus:"Refresh registration status", guardianSwitchAction:"Sign out and continue as guardian", guardianAccountInstructions:"The guardian must use an active Guardian account created by the competition admin. Its registered contact email must exactly match the guardian email entered above. If the guardian does not have an account, contact the competition admin first.", batchSelectionHelp:"Your selected batch will be assigned to the registration. Times are India Standard Time (IST).", preferredBatchLabel:"Preferred batch", requestCreated:"Request created. Share the reference with the named guardian. They must sign in using that exact email and confirm consent.", consentRecorded:"Guardian consent recorded. Registration is awaiting eligibility review.", noRegistrationRef:"Guardian consent was received, but no registration reference was returned. Contact support before paying.", requestReference:"Request reference", consentVersionLabel:"Consent version", serviceUnavailable:"Registration service is unavailable until the dedicated Abacus Supabase URL and publishable key are configured.", configRequired:"Deployment configuration required", opensAt:"Registration opens 29 December 2026 at 12:00 AM IST", locked:"Registration details and ₹399 pre-booking payment are locked until midnight. Please return after opening.", saveFailed:"Your details were not confirmed as saved. Please retry.", detailsSaved:"Your contact details are saved. Continue to sign in.", connectionSave:"Could not save your details. Check your connection.", missingRequest:"The registration service did not return a request reference. Please retry.", requestFailed:"Registration request failed. Check your connection and retry.", consentFailed:"Guardian consent failed. Check your connection and retry.", paymentFailed:"Payment submission failed. Check your connection and retry.", upiIdLabel:"UPI ID", payNow:"Pay ₹399 now." },
  ta: { phoneDigitsRequired:"10 இலக்கங்கள் தேவை", validIndianMobile:"சரியான இந்திய மொபைல் எண்", digitsRemainingSuffix:" இலக்கங்கள் மீதமுள்ளன", invalidIndianMobilePrefix:"6, 7, 8 அல்லது 9-ல் தொடங்கும் எண்ணை உள்ளிடவும்", guardianFullNameLabel:"பாதுகாவலரின் முழுப் பெயர்", childFullNameLabel:"குழந்தை / பங்கேற்பாளரின் முழுப் பெயர்", childDobLabel:"குழந்தை / பங்கேற்பாளரின் பிறந்த தேதி", confirmGuardianConsent:"பாதுகாவலர் ஒப்புதலை உறுதிசெய்க", guardianConsentCompleted:"பாதுகாவலர் ஒப்புதல் வெற்றிகரமாக முடிந்தது.", yourRegistrationProgress:"உங்கள் பதிவின் முன்னேற்றம்", guardianDetailsStep:"பாதுகாவலர் விவரங்கள்", registerEyebrow:"மாணவர் / பாதுகாவலர் பாதுகாப்பான பதிவு", registerTitle:"உங்கள் போட்டிப் பதிவைத் தொடங்குங்கள்.", registerNoticeTitle:"இந்தியாவில் உள்ளவர்களுக்கு மட்டும் · முன்பதிவு ₹399 + பதிவு ₹799 · மொத்தம் ₹1,198", registerIntro:"சர்வதேச தரம் மற்றும் நேர்மையான போட்டி விதிமுறைகளுடன் இப்போட்டி நடத்தப்படுகிறது. தற்போது இந்தியாவில் உள்ளவர்கள் மட்டுமே பதிவு செய்து பங்கேற்கலாம். இந்திய 10 இலக்க மொபைல் எண் (+91) அவசியம். கட்டணம் INR-ல் இந்திய UPI மூலம் செலுத்தப்படும்; அனைத்து நேரங்களும் IST.", registerPayment:"முதலில் பதிவு மற்றும் பாதுகாவலர் சரிபார்ப்பை முடிக்கவும். திரும்ப வழங்கப்படாத ₹399 முன்பதிவுத் தொகையைச் செலுத்தவும்; ஹால் டிக்கெட் வழங்குவதற்கு முன் மீதமுள்ள ₹799 பதிவுக் கட்டணத்தைச் செலுத்த வேண்டும். மொத்தக் கட்டணம்: ₹1,198.", registerDates:"பதிவு 9 ஜனவரி 2027 இரவு 11:59 IST முடிவடையும் · வயது கணக்கீட்டு தேதி: 26 ஜனவரி 2027 · போட்டி: 14 பிப்ரவரி 2027.", step1:"படி 1 · பங்கேற்பாளர் விவரங்கள்", participantName:"மாணவர் / பங்கேற்பாளரின் முழுப் பெயர்", enterName:"முழுப் பெயரை உள்ளிடவும்", indianMobile:"இந்திய மொபைல் எண் · 10 இலக்கங்கள்", completedAge:"வயது (முழு ஆண்டுகளில்)", participantAge:"பங்கேற்பாளரின் வயது", emailAddress:"மின்னஞ்சல் முகவரி", contactConsent:"பதிவு மற்றும் உள்நுழைவு உதவிக்காக இந்த விவரங்கள் மூலம் VATTAMS குழு என்னைத் தொடர்புகொள்ள ஒப்புக்கொள்கிறேன்.", saving:"விவரங்கள் சேமிக்கப்படுகின்றன…", saveContinue:"விவரங்களைச் சேமித்து தொடரவும் →", leadPurpose:"பதிவு மற்றும் உள்நுழைவு உதவிக்காக மட்டுமே இந்த விவரங்கள் பயன்படும். இது முழுமையான போட்டிப் பதிவு அல்ல; இந்தப் படியில் கட்டணம் இல்லை.", step2:"படி 2 · உள்நுழைவு", savedSecurely:"உங்கள் தொடர்பு விவரங்கள் பாதுகாப்பாகச் சேமிக்கப்பட்டுள்ளன. உள்நுழைவில் சிக்கல் இருந்தால் போட்டிக் குழு உதவும்.", continueSignIn:"மாணவர் / பாதுகாவலர் உள்நுழைவுக்குத் தொடரவும் →", enquiryRef:"விசாரணை குறிப்பு", signedInAs:"படி 2 · உள்நுழைந்துள்ள கணக்கு", chooseStep:"இந்தக் கணக்கிற்கான சரியான படியைத் தேர்ந்தெடுக்கவும்.", studentRequest:"மாணவர் கோரிக்கை", guardianConsent:"பாதுகாவலர் ஒப்புதல்", competitionCode:"போட்டி குறியீடு", officialCode:"அதிகாரப்பூர்வ போட்டிக் குறியீடு", guardianEmail:"பெற்றோர் / பாதுகாவலர் மின்னஞ்சல்", creatingRequest:"பாதுகாப்பான கோரிக்கை உருவாக்கப்படுகிறது…", createRequest:"பாதுகாவலர் ஒப்புதல் கோரிக்கையை உருவாக்கவும்", requestPurpose:"இந்தப் படியில் மாணவர் கணக்கு குறிப்பு மற்றும் பாதுகாவலர் மின்னஞ்சல் மட்டுமே சேமிக்கப்படும். பங்கேற்பாளர் பெயர் அல்லது பிறந்த தேதி சேகரிக்கப்படாது. கோரிக்கை 24 மணி நேரத்தில் காலாவதியாகும்; பாதுகாவலர் தனியாக உள்நுழைந்து ஒப்புதலைப் பார்த்த பிறகே விவரங்களை உள்ளிடுவார்.", requestRef:"மாணவர் கோரிக்கை குறிப்பு", pasteUuid:"மாணவர் பகிர்ந்த கோரிக்கை UUID-ஐ ஒட்டவும்", participantNameLabel:"பங்கேற்பாளர் பெயர்", entryName:"பதிவில் காட்ட வேண்டிய பெயர்", dob:"பங்கேற்பாளரின் பிறந்த தேதி", guardianDeclaration:"இந்தக் கோரிக்கையில் உள்ள சரிபார்க்கப்பட்ட மின்னஞ்சலைப் பயன்படுத்தும் பெற்றோர் / சட்டப்பூர்வ பாதுகாவலர் நான். ஒப்புதல் சுருக்கத்தைப் படித்து, இந்தப் போட்டிக்காக அளிக்கும் பங்கேற்பாளர் விவரங்களைச் செயலாக்க அனுமதிக்கிறேன்.", confirmingConsent:"ஒப்புதல் உறுதிசெய்யப்படுகிறது…", confirmConsent:"பாதுகாவலர் ஒப்புதலை உறுதிசெய்யவும்", consentSummary:"பாதுகாவலர் ஒப்புதல் சுருக்கம்", consentSummaryText:"இந்தப் பங்கேற்பாளரின் பெற்றோர் அல்லது சட்டப்பூர்வ பாதுகாவலர் நான். வெளியிடப்பட்ட விதிமுறைகள் மற்றும் தனியுரிமை அறிவிப்பின்படி பதிவு, வயது தகுதி சரிபார்ப்பு, உதவி மற்றும் போட்டி நிர்வாகத்திற்காக விவரங்களைச் செயலாக்க VATTAMS International Abacus Competition-க்கு அனுமதி அளிக்கிறேன்.", consentVersion:"ஒப்புதல் / விதிமுறை பதிப்பு", serverVersion:"பதிப்பை சர்வர் சரிபார்க்கும்", guardianEmailMatch:"உங்கள் உள்நுழைவு மின்னஞ்சல் கோரிக்கையில் உள்ள பாதுகாவலர் மின்னஞ்சலுடன் அப்படியே பொருந்த வேண்டும். பொது பதிவு தொடங்குவதற்கு முன் முழு தனியுரிமை அறிவிப்பும் இறுதி ஒப்புதல் உரையும் வெளியிடப்பட வேண்டும். உறுதிப்படுத்தல் தகுதி சரிபார்ப்புக்கே அனுப்பும்; தேர்வு அணுகல் வழங்காது.", allPaymentsVerified:"போட்டிக்கான அனைத்து கட்டணங்களும் சரிபார்க்கப்பட்டன. ஹால் டிக்கெட்டை போட்டி நிர்வாகம் வெளியிடும்.", eligibilityWaiting:"முன்பதிவு கட்டணம் சரிபார்க்கப்பட்டது. தகுதி ஒப்புதல் கிடைத்ததும் மீதித் தொகை திறக்கப்படும்.", paymentUnderReview:"கட்டணக் குறிப்பு நிர்வாகச் சரிபார்ப்புக்காகக் காத்திருக்கிறது.", refreshStatus:"பதிவு நிலையைப் புதுப்பி", guardianSwitchAction:"வெளியேறி பெற்றோர் கணக்கில் தொடரவும்", guardianAccountInstructions:"போட்டி நிர்வாகி உருவாக்கிய செயலில் உள்ள Guardian கணக்கை பெற்றோர் பயன்படுத்த வேண்டும். அதன் பதிவு செய்யப்பட்ட மின்னஞ்சல் மேலே உள்ளிட்ட மின்னஞ்சலுடன் பொருந்த வேண்டும். கணக்கு இல்லையெனில் முதலில் போட்டி நிர்வாகியைத் தொடர்புகொள்ளவும்.", batchSelectionHelp:"நீங்கள் தேர்ந்தெடுக்கும் பேட்ச் பதிவுக்கு ஒதுக்கப்படும். நேரங்கள் இந்திய நேரம் (IST).", preferredBatchLabel:"விருப்பமான பேட்ச்", requestCreated:"கோரிக்கை உருவாக்கப்பட்டது. குறிப்பை பாதுகாவலருடன் பகிரவும். அவர் அதே மின்னஞ்சலில் உள்நுழைந்து ஒப்புதல் அளிக்க வேண்டும்.", consentRecorded:"பாதுகாவலர் ஒப்புதல் பதிவு செய்யப்பட்டது. பதிவு தகுதி சரிபார்ப்புக்காகக் காத்திருக்கிறது.", noRegistrationRef:"ஒப்புதல் பெறப்பட்டது; ஆனால் பதிவு குறிப்பு கிடைக்கவில்லை. பணம் செலுத்துவதற்கு முன் உதவிக் குழுவைத் தொடர்புகொள்ளவும்.", requestReference:"கோரிக்கை குறிப்பு", consentVersionLabel:"ஒப்புதல் பதிப்பு", serviceUnavailable:"தனிப்பட்ட Abacus Supabase URL மற்றும் publishable key அமைக்கப்படும் வரை பதிவுச் சேவை கிடைக்காது.", configRequired:"Deployment அமைப்பு தேவை", opensAt:"பதிவு 29 டிசம்பர் 2026 அதிகாலை 12:00 மணிக்குத் தொடங்கும்", locked:"நள்ளிரவு வரை பதிவு விவரங்களும் ₹399 முன்பதிவுக் கட்டணமும் முடக்கப்பட்டுள்ளன. தொடங்கிய பிறகு வரவும்.", saveFailed:"உங்கள் விவரங்கள் சேமிக்கப்பட்டது உறுதியாகவில்லை. மீண்டும் முயற்சிக்கவும்.", detailsSaved:"உங்கள் தொடர்பு விவரங்கள் சேமிக்கப்பட்டுள்ளன. உள்நுழைய தொடரவும்.", connectionSave:"விவரங்களைச் சேமிக்க முடியவில்லை. இணைய இணைப்பைச் சரிபார்க்கவும்.", missingRequest:"பதிவுச் சேவை கோரிக்கை குறிப்பை வழங்கவில்லை. மீண்டும் முயற்சிக்கவும்.", requestFailed:"பதிவு கோரிக்கை தோல்வியடைந்தது. இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.", consentFailed:"பாதுகாவலர் ஒப்புதல் தோல்வியடைந்தது. இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.", paymentFailed:"கட்டணச் சமர்ப்பிப்பு தோல்வியடைந்தது. இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.", upiIdLabel:"UPI ஐடி", payNow:"இப்போது ₹399 செலுத்தவும்." },
  hi: { phoneDigitsRequired:"10 अंक आवश्यक हैं", validIndianMobile:"मान्य भारतीय मोबाइल नंबर", digitsRemainingSuffix:" अंक शेष", invalidIndianMobilePrefix:"6, 7, 8 या 9 से शुरू होने वाला नंबर दर्ज करें", guardianFullNameLabel:"अभिभावक का पूरा नाम", childFullNameLabel:"बच्चे / प्रतिभागी का पूरा नाम", childDobLabel:"बच्चे / प्रतिभागी की जन्मतिथि", confirmGuardianConsent:"अभिभावक की सहमति की पुष्टि करें", guardianConsentCompleted:"अभिभावक की सहमति सफलतापूर्वक पूरी हुई।", yourRegistrationProgress:"आपकी पंजीकरण प्रगति", guardianDetailsStep:"अभिभावक का विवरण", registerEyebrow:"छात्र / अभिभावक सुरक्षित पंजीकरण", registerTitle:"अपनी प्रतियोगिता प्रविष्टि शुरू करें।", registerNoticeTitle:"केवल भारत में · अग्रिम ₹399 + पंजीकरण ₹799 · कुल ₹1,198", registerIntro:"यह प्रतियोगिता अंतरराष्ट्रीय मानकों और निष्पक्षता के सिद्धांतों के अनुसार आयोजित होती है। फिलहाल केवल भारत में रहने वाले लोग पंजीकरण और भागीदारी कर सकते हैं। भारतीय 10 अंकों का मोबाइल नंबर (+91) आवश्यक है। शुल्क INR में भारतीय UPI से लिया जाएगा; सभी समय IST हैं।", registerPayment:"पहले पंजीकरण और अभिभावक सत्यापन पूरा करें। ₹399 अग्रिम राशि वापस नहीं की जाएगी; हॉल टिकट जारी होने से पहले शेष ₹799 पंजीकरण शुल्क जमा करें। कुल शुल्क: ₹1,198।", registerDates:"पंजीकरण 9 जनवरी 2027 रात 11:59 IST पर बंद होगा · आयु कटऑफ 26 जनवरी 2027 · प्रतियोगिता: 14 फरवरी 2027।", step1:"चरण 1 · प्रतिभागी विवरण", participantName:"छात्र / प्रतिभागी का पूरा नाम", enterName:"पूरा नाम दर्ज करें", indianMobile:"भारतीय मोबाइल नंबर · 10 अंक", completedAge:"आयु (पूरे वर्ष)", participantAge:"प्रतिभागी की आयु", emailAddress:"ईमेल पता", contactConsent:"मैं सहमत हूँ कि VATTAMS टीम पंजीकरण और लॉगिन सहायता के लिए इन विवरणों पर मुझसे संपर्क कर सकती है।", saving:"विवरण सहेजे जा रहे हैं…", saveContinue:"विवरण सहेजें और आगे बढ़ें →", leadPurpose:"इन विवरणों का उपयोग पंजीकरण और लॉगिन सहायता के लिए है। यह पूर्ण पंजीकरण नहीं है और इस चरण में भुगतान नहीं लिया जाता।", step2:"चरण 2 · साइन इन", savedSecurely:"आपके संपर्क विवरण सुरक्षित रूप से सहेजे गए हैं। लॉगिन समस्या होने पर प्रतियोगिता टीम सहायता कर सकती है।", continueSignIn:"प्रतिभागी / अभिभावक साइन इन जारी रखें →", enquiryRef:"पूछताछ संदर्भ", signedInAs:"चरण 2 · साइन इन किया है", chooseStep:"इस खाते के लिए सही चरण चुनें।", studentRequest:"छात्र अनुरोध", guardianConsent:"अभिभावक की सहमति", competitionCode:"प्रतियोगिता कोड", officialCode:"आधिकारिक प्रतियोगिता कोड", guardianEmail:"माता-पिता / अभिभावक ईमेल", creatingRequest:"सुरक्षित अनुरोध बनाया जा रहा है…", createRequest:"अभिभावक सहमति अनुरोध बनाएँ", requestPurpose:"इस चरण में केवल छात्र खाता संदर्भ और अभिभावक ईमेल सहेजे जाते हैं। प्रतिभागी का नाम या जन्मतिथि नहीं ली जाती। अनुरोध 24 घंटे में समाप्त होगा; अभिभावक अलग से साइन इन करके सहमति पढ़ने के बाद विवरण देंगे।", requestRef:"छात्र अनुरोध संदर्भ", pasteUuid:"छात्र द्वारा साझा अनुरोध UUID पेस्ट करें", participantNameLabel:"प्रतिभागी का नाम", entryName:"प्रविष्टि पर दिखाया जाने वाला नाम", dob:"प्रतिभागी की जन्मतिथि", guardianDeclaration:"मैं इस अनुरोध में दिए सत्यापित ईमेल का उपयोग करने वाला माता-पिता / कानूनी अभिभावक हूँ। मैंने सहमति सारांश पढ़ लिया है और इस प्रतियोगिता के लिए दिए विवरणों को संसाधित करने की अनुमति देता/देती हूँ।", confirmingConsent:"सहमति की पुष्टि हो रही है…", confirmConsent:"अभिभावक की सहमति की पुष्टि करें", consentSummary:"अभिभावक सहमति सारांश", consentSummaryText:"मैं इस प्रतिभागी का माता-पिता या कानूनी अभिभावक हूँ। प्रकाशित नियमों और गोपनीयता सूचना के अनुसार पंजीकरण, आयु पात्रता समीक्षा, सहायता और प्रतियोगिता प्रशासन के लिए विवरण संसाधित करने की अनुमति VATTAMS International Abacus Competition को देता/देती हूँ।", consentVersion:"सहमति / नियम संस्करण", serverVersion:"संस्करण सर्वर द्वारा जाँचा जाएगा", guardianEmailMatch:"आपका साइन-इन ईमेल अनुरोध के अभिभावक ईमेल से बिल्कुल मेल खाना चाहिए। सार्वजनिक पंजीकरण से पहले पूरी गोपनीयता सूचना और अंतिम सहमति पाठ प्रकाशित होना चाहिए। पुष्टि के बाद प्रविष्टि पात्रता समीक्षा में जाएगी; परीक्षा एक्सेस नहीं मिलेगा।", allPaymentsVerified:"प्रतियोगिता के सभी भुगतान सत्यापित हैं। हॉल टिकट प्रतियोगिता टीम जारी करेगी।", eligibilityWaiting:"अग्रिम भुगतान सत्यापित है। पात्रता स्वीकृत होने पर शेष भुगतान खुलेगा।", paymentUnderReview:"भुगतान संदर्भ व्यवस्थापक सत्यापन की प्रतीक्षा में है।", refreshStatus:"पंजीकरण स्थिति रीफ़्रेश करें", guardianSwitchAction:"साइन आउट करके अभिभावक के रूप में जारी रखें", guardianAccountInstructions:"अभिभावक को प्रतियोगिता व्यवस्थापक द्वारा बनाया गया सक्रिय Guardian खाता उपयोग करना होगा। उसका पंजीकृत ईमेल ऊपर दिए गए ईमेल से मेल खाना चाहिए। खाता न होने पर पहले व्यवस्थापक से संपर्क करें।", batchSelectionHelp:"आपके चुने हुए बैच को पंजीकरण में आवंटित किया जाएगा। समय IST है।", preferredBatchLabel:"पसंदीदा बैच", requestCreated:"अनुरोध बन गया। संदर्भ अभिभावक के साथ साझा करें। उन्हें उसी ईमेल से साइन इन करके सहमति देनी होगी।", consentRecorded:"अभिभावक की सहमति दर्ज हुई। पंजीकरण पात्रता समीक्षा की प्रतीक्षा में है।", noRegistrationRef:"सहमति मिली, लेकिन पंजीकरण संदर्भ नहीं मिला। भुगतान से पहले सहायता से संपर्क करें।", requestReference:"अनुरोध संदर्भ", consentVersionLabel:"सहमति संस्करण", serviceUnavailable:"समर्पित Abacus Supabase URL और publishable key कॉन्फ़िगर होने तक पंजीकरण सेवा उपलब्ध नहीं है।", configRequired:"डिप्लॉयमेंट कॉन्फ़िगरेशन आवश्यक", opensAt:"पंजीकरण 29 दिसंबर 2026 रात 12:00 बजे IST पर खुलेगा", locked:"आधी रात तक पंजीकरण विवरण और ₹399 अग्रिम भुगतान बंद हैं। खुलने के बाद लौटें।", saveFailed:"विवरण सहेजे जाने की पुष्टि नहीं हुई। फिर प्रयास करें।", detailsSaved:"आपके संपर्क विवरण सहेज दिए गए हैं। साइन इन जारी रखें।", connectionSave:"विवरण सहेजे नहीं जा सके। कनेक्शन जाँचें।", missingRequest:"पंजीकरण सेवा ने अनुरोध संदर्भ नहीं लौटाया। फिर प्रयास करें।", requestFailed:"पंजीकरण अनुरोध विफल हुआ। कनेक्शन जाँचकर फिर प्रयास करें।", consentFailed:"अभिभावक सहमति विफल हुई। कनेक्शन जाँचकर फिर प्रयास करें।", paymentFailed:"भुगतान जमा नहीं हुआ। कनेक्शन जाँचकर फिर प्रयास करें।", upiIdLabel:"UPI ID", payNow:"अभी ₹399 भुगतान करें।" },
  te: { phoneDigitsRequired:"10 అంకెలు అవసరం", validIndianMobile:"చెల్లుబాటు అయ్యే భారతీయ మొబైల్ నంబర్", digitsRemainingSuffix:" అంకెలు మిగిలి ఉన్నాయి", invalidIndianMobilePrefix:"6, 7, 8 లేదా 9తో ప్రారంభమయ్యే నంబర్ నమోదు చేయండి", guardianFullNameLabel:"తల్లిదండ్రి / సంరక్షకుని పూర్తి పేరు", childFullNameLabel:"పిల్లల / పాల్గొనేవారి పూర్తి పేరు", childDobLabel:"పిల్లల / పాల్గొనేవారి పుట్టిన తేదీ", confirmGuardianConsent:"సంరక్షకుని సమ్మతిని నిర్ధారించండి", guardianConsentCompleted:"సంరక్షకుని సమ్మతి విజయవంతంగా పూర్తయింది.", yourRegistrationProgress:"మీ నమోదు పురోగతి", guardianDetailsStep:"సంరక్షకుని వివరాలు", registerEyebrow:"విద్యార్థి / సంరక్షకుల సురక్షిత నమోదు", registerTitle:"మీ పోటీ ప్రవేశాన్ని ప్రారంభించండి.", registerNoticeTitle:"భారతదేశంలో ఉన్నవారికి మాత్రమే · ముందస్తు ₹399 + నమోదు ₹799 · మొత్తం ₹1,198", registerIntro:"ఈ పోటీ అంతర్జాతీయ ప్రమాణాలు మరియు న్యాయమైన పోటీ సూత్రాలతో నిర్వహించబడుతుంది. ప్రస్తుతం భారతదేశంలో ఉన్నవారు మాత్రమే నమోదు చేసుకుని పాల్గొనవచ్చు. భారతీయ 10 అంకెల మొబైల్ నంబర్ (+91) అవసరం. ఫీజులు INRలో భారతీయ UPI ద్వారా చెల్లించాలి; అన్ని సమయాలు IST.", registerPayment:"ముందుగా నమోదు మరియు సంరక్షకుల ధృవీకరణ పూర్తి చేయండి. తిరిగి చెల్లించని ₹399 ముందస్తు మొత్తాన్ని చెల్లించండి; హాల్ టికెట్ జారీకి ముందు మిగిలిన ₹799 నమోదు ఫీజు చెల్లించాలి. మొత్తం ఫీజు: ₹1,198.", registerDates:"నమోదు 9 జనవరి 2027 రాత్రి 11:59 ISTకు ముగుస్తుంది · వయస్సు కటాఫ్ 26 జనవరి 2027 · పోటీ: 14 ఫిబ్రవరి 2027.", step1:"దశ 1 · పాల్గొనేవారి వివరాలు", participantName:"విద్యార్థి / పాల్గొనేవారి పూర్తి పేరు", enterName:"పూర్తి పేరు నమోదు చేయండి", indianMobile:"భారతీయ మొబైల్ నంబర్ · 10 అంకెలు", completedAge:"వయస్సు (పూర్తి సంవత్సరాల్లో)", participantAge:"పాల్గొనేవారి వయస్సు", emailAddress:"ఈమెయిల్ చిరునామా", contactConsent:"నమోదు మరియు లాగిన్ సహాయం కోసం ఈ వివరాలతో VATTAMS బృందం నన్ను సంప్రదించడానికి అంగీకరిస్తున్నాను.", saving:"వివరాలు సేవ్ అవుతున్నాయి…", saveContinue:"వివరాలు సేవ్ చేసి కొనసాగండి →", leadPurpose:"ఈ వివరాలు నమోదు మరియు లాగిన్ సహాయం కోసం మాత్రమే. ఇది పూర్తి పోటీ నమోదు కాదు; ఈ దశలో చెల్లింపు లేదు.", step2:"దశ 2 · సైన్ ఇన్", savedSecurely:"మీ సంప్రదింపు వివరాలు సురక్షితంగా సేవ్ అయ్యాయి. లాగిన్ సమస్య ఉంటే పోటీ బృందం సహాయం చేస్తుంది.", continueSignIn:"పాల్గొనేవారి / సంరక్షకుల సైన్ ఇన్‌కు కొనసాగండి →", enquiryRef:"విచారణ సూచన", signedInAs:"దశ 2 · సైన్ ఇన్ చేసిన ఖాతా", chooseStep:"ఈ ఖాతాకు సరైన దశను ఎంచుకోండి.", studentRequest:"విద్యార్థి అభ్యర్థన", guardianConsent:"సంరక్షకుల సమ్మతి", competitionCode:"పోటీ కోడ్", officialCode:"అధికారిక పోటీ కోడ్", guardianEmail:"తల్లిదండ్రులు / సంరక్షకుల ఈమెయిల్", creatingRequest:"సురక్షిత అభ్యర్థన సృష్టిస్తోంది…", createRequest:"సంరక్షకుల సమ్మతి అభ్యర్థన సృష్టించండి", requestPurpose:"ఈ దశలో విద్యార్థి ఖాతా సూచన మరియు సంరక్షకుల ఈమెయిల్ మాత్రమే నిల్వ చేయబడతాయి. పాల్గొనేవారి పేరు లేదా పుట్టిన తేదీ సేకరించబడదు. అభ్యర్థన 24 గంటల్లో ముగుస్తుంది; సంరక్షకులు విడిగా సైన్ ఇన్ చేసి సమ్మతి చదివిన తర్వాత వివరాలు ఇస్తారు.", requestRef:"విద్యార్థి అభ్యర్థన సూచన", pasteUuid:"విద్యార్థి పంచుకున్న అభ్యర్థన UUIDను పేస్ట్ చేయండి", participantNameLabel:"పాల్గొనేవారి పేరు", entryName:"ఎంట్రీలో చూపించాల్సిన పేరు", dob:"పాల్గొనేవారి పుట్టిన తేదీ", guardianDeclaration:"ఈ అభ్యర్థనలోని ధృవీకరించిన ఈమెయిల్‌ను ఉపయోగిస్తున్న తల్లిదండ్రి / చట్టబద్ధ సంరక్షకుడిని నేను. సమ్మతి సారాంశాన్ని చదివి, ఈ పోటీకి సమర్పించే వివరాలను ప్రాసెస్ చేయడానికి అనుమతిస్తున్నాను.", confirmingConsent:"సమ్మతిని నిర్ధారిస్తోంది…", confirmConsent:"సంరక్షకుల సమ్మతిని నిర్ధారించండి", consentSummary:"సంరక్షకుల సమ్మతి సారాంశం", consentSummaryText:"ఈ పాల్గొనేవారి తల్లిదండ్రి లేదా చట్టబద్ధ సంరక్షకుడిని నేను. ప్రచురించిన నియమాలు మరియు గోప్యతా నోటీసు ప్రకారం నమోదు, వయస్సు అర్హత పరిశీలన, సహాయం మరియు పోటీ నిర్వహణ కోసం వివరాలను ప్రాసెస్ చేయడానికి VATTAMS International Abacus Competitionకు అనుమతి ఇస్తున్నాను.", consentVersion:"సమ్మతి / నియమాల సంచిక", serverVersion:"సంచికను సర్వర్ తనిఖీ చేస్తుంది", guardianEmailMatch:"మీ సైన్-ఇన్ ఈమెయిల్ అభ్యర్థనలోని సంరక్షకుల ఈమెయిల్‌తో అచ్చంగా సరిపోవాలి. పబ్లిక్ నమోదు ముందు పూర్తి గోప్యతా నోటీసు, తుది సమ్మతి వచనం ప్రచురించాలి. నిర్ధారణ తర్వాత ఎంట్రీ అర్హత పరిశీలనకు వెళ్తుంది; పరీక్ష యాక్సెస్ లభించదు.", allPaymentsVerified:"పోటీకి సంబంధించిన అన్ని చెల్లింపులు ధృవీకరించబడ్డాయి. హాల్ టికెట్‌ను పోటీ బృందం విడుదల చేస్తుంది.", eligibilityWaiting:"ముందస్తు చెల్లింపు ధృవీకరించబడింది. అర్హత ఆమోదం తర్వాత మిగిలిన చెల్లింపు అందుబాటులో ఉంటుంది.", paymentUnderReview:"చెల్లింపు రిఫరెన్స్ అడ్మిన్ ధృవీకరణ కోసం వేచి ఉంది.", refreshStatus:"నమోదు స్థితిని రిఫ్రెష్ చేయండి", guardianSwitchAction:"సైన్ అవుట్ చేసి గార్డియన్‌గా కొనసాగండి", guardianAccountInstructions:"గార్డియన్ పోటీ అడ్మిన్ సృష్టించిన యాక్టివ్ Guardian ఖాతాను ఉపయోగించాలి. దాని నమోదు చేసిన ఇమెయిల్ పైన ఇచ్చిన ఇమెయిల్‌తో సరిపోవాలి. ఖాతా లేకపోతే ముందుగా అడ్మిన్‌ను సంప్రదించండి.", batchSelectionHelp:"మీరు ఎంచుకున్న బ్యాచ్ రిజిస్ట్రేషన్‌కు కేటాయించబడుతుంది. సమయాలు IST.", preferredBatchLabel:"ఇష్టమైన బ్యాచ్", requestCreated:"అభ్యర్థన సృష్టించబడింది. సూచనను సంరక్షకులతో పంచుకోండి. వారు అదే ఈమెయిల్‌తో సైన్ ఇన్ చేసి సమ్మతి ఇవ్వాలి.", consentRecorded:"సంరక్షకుల సమ్మతి నమోదు అయింది. నమోదు అర్హత పరిశీలన కోసం వేచి ఉంది.", noRegistrationRef:"సమ్మతి అందింది, కానీ నమోదు సూచన రాలేదు. చెల్లించే ముందు సహాయ బృందాన్ని సంప్రదించండి.", requestReference:"అభ్యర్థన సూచన", consentVersionLabel:"సమ్మతి సంచిక", serviceUnavailable:"ప్రత్యేక Abacus Supabase URL మరియు publishable key కాన్ఫిగర్ చేసే వరకు నమోదు సేవ అందుబాటులో ఉండదు.", configRequired:"డిప్లాయ్‌మెంట్ కాన్ఫిగరేషన్ అవసరం", opensAt:"నమోదు 29 డిసెంబర్ 2026 రాత్రి 12:00 ISTకు ప్రారంభమవుతుంది", locked:"అర్ధరాత్రి వరకు నమోదు వివరాలు, ₹399 ముందస్తు చెల్లింపు నిలిపివేయబడ్డాయి. ప్రారంభమైన తర్వాత తిరిగి రండి.", saveFailed:"మీ వివరాలు సేవ్ అయినట్లు నిర్ధారణ కాలేదు. మళ్లీ ప్రయత్నించండి.", detailsSaved:"మీ సంప్రదింపు వివరాలు సేవ్ అయ్యాయి. సైన్ ఇన్ కొనసాగించండి.", connectionSave:"వివరాలు సేవ్ కాలేదు. కనెక్షన్ తనిఖీ చేయండి.", missingRequest:"నమోదు సేవ అభ్యర్థన సూచన ఇవ్వలేదు. మళ్లీ ప్రయత్నించండి.", requestFailed:"నమోదు అభ్యర్థన విఫలమైంది. కనెక్షన్ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.", consentFailed:"సంరక్షకుల సమ్మతి విఫలమైంది. కనెక్షన్ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.", paymentFailed:"చెల్లింపు సమర్పణ విఫలమైంది. కనెక్షన్ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.", upiIdLabel:"UPI ID", payNow:"ఇప్పుడే ₹399 చెల్లించండి." },
  kn: { phoneDigitsRequired:"10 ಅಂಕೆಗಳು ಅಗತ್ಯವಿದೆ", validIndianMobile:"ಮಾನ್ಯ ಭಾರತೀಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ", digitsRemainingSuffix:" ಅಂಕೆಗಳು ಬಾಕಿ ಇವೆ", invalidIndianMobilePrefix:"6, 7, 8 ಅಥವಾ 9ರಿಂದ ಆರಂಭವಾಗುವ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ", guardianFullNameLabel:"ಪೋಷಕರ ಪೂರ್ಣ ಹೆಸರು", childFullNameLabel:"ಮಗು / ಭಾಗವಹಿಸುವವರ ಪೂರ್ಣ ಹೆಸರು", childDobLabel:"ಮಗು / ಭಾಗವಹಿಸುವವರ ಜನ್ಮ ದಿನಾಂಕ", confirmGuardianConsent:"ಪೋಷಕರ ಒಪ್ಪಿಗೆಯನ್ನು ದೃಢೀಕರಿಸಿ", guardianConsentCompleted:"ಪೋಷಕರ ಒಪ್ಪಿಗೆ ಯಶಸ್ವಿಯಾಗಿ ಪೂರ್ಣಗೊಂಡಿದೆ.", yourRegistrationProgress:"ನಿಮ್ಮ ನೋಂದಣಿ ಪ್ರಗತಿ", guardianDetailsStep:"ಪೋಷಕರ ವಿವರಗಳು", registerEyebrow:"ವಿದ್ಯಾರ್ಥಿ / ಪೋಷಕರ ಸುರಕ್ಷಿತ ನೋಂದಣಿ", registerTitle:"ನಿಮ್ಮ ಸ್ಪರ್ಧೆಯ ನೋಂದಣಿಯನ್ನು ಪ್ರಾರಂಭಿಸಿ.", registerNoticeTitle:"ಭಾರತದಲ್ಲಿರುವವರಿಗೆ ಮಾತ್ರ · ಮುಂಗಡ ₹399 + ನೋಂದಣಿ ₹799 · ಒಟ್ಟು ₹1,198", registerIntro:"ಈ ಸ್ಪರ್ಧೆಯನ್ನು ಅಂತರರಾಷ್ಟ್ರೀಯ ಮಾನದಂಡಗಳು ಮತ್ತು ನ್ಯಾಯಯುತ ಸ್ಪರ್ಧೆಯ ತತ್ವಗಳೊಂದಿಗೆ ನಡೆಸಲಾಗುತ್ತದೆ. ಪ್ರಸ್ತುತ ಭಾರತದಲ್ಲಿರುವವರು ಮಾತ್ರ ನೋಂದಣಿ ಮಾಡಿ ಭಾಗವಹಿಸಬಹುದು. ಭಾರತೀಯ 10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (+91) ಅಗತ್ಯ. ಶುಲ್ಕವನ್ನು INRನಲ್ಲಿ ಭಾರತೀಯ UPI ಮೂಲಕ ಪಾವತಿಸಬೇಕು; ಎಲ್ಲಾ ಸಮಯಗಳು IST.", registerPayment:"ಮೊದಲು ನೋಂದಣಿ ಮತ್ತು ಪೋಷಕರ ಪರಿಶೀಲನೆಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ. ಮರುಪಾವತಿಸಲಾಗದ ₹399 ಮುಂಗಡ ಮೊತ್ತವನ್ನು ಪಾವತಿಸಿ; ಹಾಲ್ ಟಿಕೆಟ್ ನೀಡುವ ಮೊದಲು ಉಳಿದ ₹799 ನೋಂದಣಿ ಶುಲ್ಕವನ್ನು ಪಾವತಿಸಬೇಕು. ಒಟ್ಟು ಶುಲ್ಕ: ₹1,198.", registerDates:"ನೋಂದಣಿ 9 ಜನವರಿ 2027 ರಾತ್ರಿ 11:59 ISTಕ್ಕೆ ಮುಕ್ತಾಯ · ವಯಸ್ಸಿನ ಕಟಾಫ್ 26 ಜನವರಿ 2027 · ಸ್ಪರ್ಧೆ: 14 ಫೆಬ್ರವರಿ 2027.", step1:"ಹಂತ 1 · ಭಾಗವಹಿಸುವವರ ವಿವರಗಳು", participantName:"ವಿದ್ಯಾರ್ಥಿ / ಭಾಗವಹಿಸುವವರ ಪೂರ್ಣ ಹೆಸರು", enterName:"ಪೂರ್ಣ ಹೆಸರನ್ನು ನಮೂದಿಸಿ", indianMobile:"ಭಾರತೀಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ · 10 ಅಂಕೆಗಳು", completedAge:"ವಯಸ್ಸು (ಪೂರ್ಣ ವರ್ಷಗಳಲ್ಲಿ)", participantAge:"ಭಾಗವಹಿಸುವವರ ವಯಸ್ಸು", emailAddress:"ಇಮೇಲ್ ವಿಳಾಸ", contactConsent:"ನೋಂದಣಿ ಮತ್ತು ಲಾಗಿನ್ ಸಹಾಯಕ್ಕಾಗಿ ಈ ವಿವರಗಳ ಮೂಲಕ VATTAMS ತಂಡ ನನ್ನನ್ನು ಸಂಪರ್ಕಿಸಲು ಒಪ್ಪುತ್ತೇನೆ.", saving:"ವಿವರಗಳನ್ನು ಉಳಿಸಲಾಗುತ್ತಿದೆ…", saveContinue:"ವಿವರಗಳನ್ನು ಉಳಿಸಿ ಮುಂದುವರಿಯಿರಿ →", leadPurpose:"ಈ ವಿವರಗಳನ್ನು ನೋಂದಣಿ ಮತ್ತು ಲಾಗಿನ್ ಸಹಾಯಕ್ಕಾಗಿ ಮಾತ್ರ ಬಳಸಲಾಗುತ್ತದೆ. ಇದು ಪೂರ್ಣ ಸ್ಪರ್ಧಾ ನೋಂದಣಿ ಅಲ್ಲ; ಈ ಹಂತದಲ್ಲಿ ಪಾವತಿ ಇಲ್ಲ.", step2:"ಹಂತ 2 · ಸೈನ್ ಇನ್", savedSecurely:"ನಿಮ್ಮ ಸಂಪರ್ಕ ವಿವರಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸಲಾಗಿದೆ. ಲಾಗಿನ್ ಸಮಸ್ಯೆಯಿದ್ದರೆ ಸ್ಪರ್ಧಾ ತಂಡ ಸಹಾಯ ಮಾಡುತ್ತದೆ.", continueSignIn:"ಭಾಗವಹಿಸುವವರು / ಪೋಷಕರ ಸೈನ್ ಇನ್ ಮುಂದುವರಿಸಿ →", enquiryRef:"ವಿಚಾರಣೆ ಉಲ್ಲೇಖ", signedInAs:"ಹಂತ 2 · ಸೈನ್ ಇನ್ ಆಗಿರುವ ಖಾತೆ", chooseStep:"ಈ ಖಾತೆಗೆ ಸರಿಯಾದ ಹಂತ ಆಯ್ಕೆಮಾಡಿ.", studentRequest:"ವಿದ್ಯಾರ್ಥಿ ವಿನಂತಿ", guardianConsent:"ಪೋಷಕರ ಒಪ್ಪಿಗೆ", competitionCode:"ಸ್ಪರ್ಧಾ ಕೋಡ್", officialCode:"ಅಧಿಕೃತ ಸ್ಪರ್ಧಾ ಕೋಡ್", guardianEmail:"ಪೋಷಕರು / ಸಂರಕ್ಷಕರ ಇಮೇಲ್", creatingRequest:"ಸುರಕ್ಷಿತ ವಿನಂತಿ ರಚಿಸಲಾಗುತ್ತಿದೆ…", createRequest:"ಪೋಷಕರ ಒಪ್ಪಿಗೆ ವಿನಂತಿ ರಚಿಸಿ", requestPurpose:"ಈ ಹಂತದಲ್ಲಿ ವಿದ್ಯಾರ್ಥಿ ಖಾತೆ ಉಲ್ಲೇಖ ಮತ್ತು ಪೋಷಕರ ಇಮೇಲ್ ಮಾತ್ರ ಉಳಿಸಲಾಗುತ್ತದೆ. ಭಾಗವಹಿಸುವವರ ಹೆಸರು ಅಥವಾ ಜನ್ಮದಿನಾಂಕ ಸಂಗ್ರಹಿಸುವುದಿಲ್ಲ. ವಿನಂತಿ 24 ಗಂಟೆಗಳಲ್ಲಿ ಮುಗಿಯುತ್ತದೆ; ಪೋಷಕರು ಪ್ರತ್ಯೇಕವಾಗಿ ಸೈನ್ ಇನ್ ಮಾಡಿ ಒಪ್ಪಿಗೆ ಓದಿದ ನಂತರ ವಿವರ ನೀಡುತ್ತಾರೆ.", requestRef:"ವಿದ್ಯಾರ್ಥಿ ವಿನಂತಿ ಉಲ್ಲೇಖ", pasteUuid:"ವಿದ್ಯಾರ್ಥಿ ಹಂಚಿದ ವಿನಂತಿ UUID ಅಂಟಿಸಿ", participantNameLabel:"ಭಾಗವಹಿಸುವವರ ಹೆಸರು", entryName:"ನಮೂದಿನಲ್ಲಿ ತೋರಿಸಬೇಕಾದ ಹೆಸರು", dob:"ಭಾಗವಹಿಸುವವರ ಜನ್ಮ ದಿನಾಂಕ", guardianDeclaration:"ಈ ವಿನಂತಿಯ ಪರಿಶೀಲಿತ ಇಮೇಲ್ ಬಳಸುವ ಪೋಷಕ / ಕಾನೂನುಬದ್ಧ ಸಂರಕ್ಷಕ ನಾನು. ಒಪ್ಪಿಗೆ ಸಾರಾಂಶ ಓದಿ, ಈ ಸ್ಪರ್ಧೆಗೆ ಸಲ್ಲಿಸುವ ವಿವರಗಳನ್ನು ಪ್ರಕ್ರಿಯೆಗೊಳಿಸಲು ಅನುಮತಿ ನೀಡುತ್ತೇನೆ.", confirmingConsent:"ಒಪ್ಪಿಗೆಯನ್ನು ದೃಢೀಕರಿಸಲಾಗುತ್ತಿದೆ…", confirmConsent:"ಪೋಷಕರ ಒಪ್ಪಿಗೆಯನ್ನು ದೃಢೀಕರಿಸಿ", consentSummary:"ಪೋಷಕರ ಒಪ್ಪಿಗೆ ಸಾರಾಂಶ", consentSummaryText:"ಈ ಭಾಗವಹಿಸುವವರ ಪೋಷಕ ಅಥವಾ ಕಾನೂನುಬದ್ಧ ಸಂರಕ್ಷಕ ನಾನು. ಪ್ರಕಟಿತ ನಿಯಮಗಳು ಮತ್ತು ಗೌಪ್ಯತಾ ಸೂಚನೆಯಂತೆ ನೋಂದಣಿ, ವಯಸ್ಸಿನ ಅರ್ಹತಾ ಪರಿಶೀಲನೆ, ಸಹಾಯ ಮತ್ತು ಸ್ಪರ್ಧಾ ನಿರ್ವಹಣೆಗಾಗಿ ವಿವರಗಳನ್ನು ಪ್ರಕ್ರಿಯೆಗೊಳಿಸಲು VATTAMS International Abacus Competitionಗೆ ಅನುಮತಿ ನೀಡುತ್ತೇನೆ.", consentVersion:"ಒಪ್ಪಿಗೆ / ನಿಯಮಗಳ ಆವೃತ್ತಿ", serverVersion:"ಆವೃತ್ತಿಯನ್ನು ಸರ್ವರ್ ಪರಿಶೀಲಿಸುತ್ತದೆ", guardianEmailMatch:"ನಿಮ್ಮ ಸೈನ್-ಇನ್ ಇಮೇಲ್ ವಿನಂತಿಯಲ್ಲಿರುವ ಪೋಷಕರ ಇಮೇಲ್‌ಗೆ ಅಕ್ಷರಶಃ ಹೊಂದಿಕೆಯಾಗಬೇಕು. ಸಾರ್ವಜನಿಕ ನೋಂದಣಿಗೆ ಮೊದಲು ಸಂಪೂರ್ಣ ಗೌಪ್ಯತಾ ಸೂಚನೆ ಮತ್ತು ಅಂತಿಮ ಒಪ್ಪಿಗೆ ಪಠ್ಯ ಪ್ರಕಟಿಸಬೇಕು. ದೃಢೀಕರಣದ ನಂತರ ಪ್ರವೇಶ ಅರ್ಹತಾ ಪರಿಶೀಲನೆಗೆ ಹೋಗುತ್ತದೆ; ಪರೀಕ್ಷಾ ಪ್ರವೇಶ ಸಿಗುವುದಿಲ್ಲ.", allPaymentsVerified:"ಸ್ಪರ್ಧೆಯ ಎಲ್ಲಾ ಪಾವತಿಗಳು ಪರಿಶೀಲಿಸಲಾಗಿದೆ. ಹಾಲ್ ಟಿಕೆಟ್ ಅನ್ನು ಸ್ಪರ್ಧಾ ತಂಡ ಬಿಡುಗಡೆ ಮಾಡುತ್ತದೆ.", eligibilityWaiting:"ಮುಂಗಡ ಪಾವತಿ ಪರಿಶೀಲಿಸಲಾಗಿದೆ. ಅರ್ಹತೆ ಅನುಮೋದನೆಯಾದ ನಂತರ ಬಾಕಿ ಪಾವತಿ ತೆರೆಯುತ್ತದೆ.", paymentUnderReview:"ಪಾವತಿ ಉಲ್ಲೇಖ ನಿರ್ವಾಹಕರ ಪರಿಶೀಲನೆಗಾಗಿ ಕಾಯುತ್ತಿದೆ.", refreshStatus:"ನೋಂದಣಿ ಸ್ಥಿತಿಯನ್ನು ರಿಫ್ರೆಶ್ ಮಾಡಿ", guardianSwitchAction:"ಸೈನ್ ಔಟ್ ಮಾಡಿ Guardian ಆಗಿ ಮುಂದುವರಿಯಿರಿ", guardianAccountInstructions:"ಪೋಷಕರು ಸ್ಪರ್ಧೆಯ ನಿರ್ವಾಹಕರು ರಚಿಸಿದ ಸಕ್ರಿಯ Guardian ಖಾತೆಯನ್ನು ಬಳಸಬೇಕು. ಅದರ ನೋಂದಾಯಿತ ಇಮೇಲ್ ಮೇಲಿನ ಇಮೇಲ್‌ಗೆ ಹೊಂದಿರಬೇಕು. ಖಾತೆ ಇಲ್ಲದಿದ್ದರೆ ಮೊದಲು ನಿರ್ವಾಹಕರನ್ನು ಸಂಪರ್ಕಿಸಿ.", batchSelectionHelp:"ನೀವು ಆಯ್ಕೆ ಮಾಡಿದ ಬ್ಯಾಚ್ ನೋಂದಣಿಗೆ ಹಂಚಲಾಗುತ್ತದೆ. ಸಮಯ IST.", preferredBatchLabel:"ಆದ್ಯತೆಯ ಬ್ಯಾಚ್", requestCreated:"ವಿನಂತಿ ರಚಿಸಲಾಗಿದೆ. ಉಲ್ಲೇಖವನ್ನು ಪೋಷಕರೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಿ. ಅವರು ಅದೇ ಇಮೇಲ್‌ನಿಂದ ಸೈನ್ ಇನ್ ಮಾಡಿ ಒಪ್ಪಿಗೆ ನೀಡಬೇಕು.", consentRecorded:"ಪೋಷಕರ ಒಪ್ಪಿಗೆ ದಾಖಲಿಸಲಾಗಿದೆ. ನೋಂದಣಿ ಅರ್ಹತಾ ಪರಿಶೀಲನೆಗಾಗಿ ಕಾಯುತ್ತಿದೆ.", noRegistrationRef:"ಒಪ್ಪಿಗೆ ಸ್ವೀಕರಿಸಲಾಗಿದೆ, ಆದರೆ ನೋಂದಣಿ ಉಲ್ಲೇಖ ಬಂದಿಲ್ಲ. ಪಾವತಿಸುವ ಮೊದಲು ಸಹಾಯ ತಂಡವನ್ನು ಸಂಪರ್ಕಿಸಿ.", requestReference:"ವಿನಂತಿ ಉಲ್ಲೇಖ", consentVersionLabel:"ಒಪ್ಪಿಗೆ ಆವೃತ್ತಿ", serviceUnavailable:"ಮೀಸಲಾದ Abacus Supabase URL ಮತ್ತು publishable key ಸಂರಚಿಸುವವರೆಗೆ ನೋಂದಣಿ ಸೇವೆ ಲಭ್ಯವಿರುವುದಿಲ್ಲ.", configRequired:"ಡಿಪ್ಲಾಯ್‌ಮೆಂಟ್ ಸಂರಚನೆ ಅಗತ್ಯ", opensAt:"ನೋಂದಣಿ 29 ಡಿಸೆಂಬರ್ 2026 ರಾತ್ರಿ 12:00 ISTಕ್ಕೆ ತೆರೆಯುತ್ತದೆ", locked:"ಮಧ್ಯರಾತ್ರಿವರೆಗೆ ನೋಂದಣಿ ವಿವರಗಳು ಮತ್ತು ₹399 ಮುಂಗಡ ಪಾವತಿ ಲಾಕ್ ಆಗಿರುತ್ತವೆ. ನಂತರ ಮರಳಿ ಬನ್ನಿ.", saveFailed:"ನಿಮ್ಮ ವಿವರಗಳು ಉಳಿದಿರುವುದು ದೃಢಪಟ್ಟಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.", detailsSaved:"ನಿಮ್ಮ ಸಂಪರ್ಕ ವಿವರಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ. ಸೈನ್ ಇನ್ ಮುಂದುವರಿಸಿ.", connectionSave:"ವಿವರಗಳನ್ನು ಉಳಿಸಲಾಗಲಿಲ್ಲ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ.", missingRequest:"ನೋಂದಣಿ ಸೇವೆ ವಿನಂತಿ ಉಲ್ಲೇಖ ನೀಡಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.", requestFailed:"ನೋಂದಣಿ ವಿನಂತಿ ವಿಫಲವಾಗಿದೆ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.", consentFailed:"ಪೋಷಕರ ಒಪ್ಪಿಗೆ ವಿಫಲವಾಗಿದೆ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.", paymentFailed:"ಪಾವತಿ ಸಲ್ಲಿಕೆ ವಿಫಲವಾಗಿದೆ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.", upiIdLabel:"UPI ID", payNow:"ಈಗಲೇ ₹399 ಪಾವತಿಸಿ." },
  ml: { phoneDigitsRequired:"10 അക്കങ്ങൾ ആവശ്യമാണ്", validIndianMobile:"സാധുവായ ഇന്ത്യൻ മൊബൈൽ നമ്പർ", digitsRemainingSuffix:" അക്കങ്ങൾ കൂടി വേണം", invalidIndianMobilePrefix:"6, 7, 8 അല്ലെങ്കിൽ 9-ൽ തുടങ്ങുന്ന നമ്പർ നൽകുക", guardianFullNameLabel:"രക്ഷിതാവിന്റെ പൂർണ്ണ പേര്", childFullNameLabel:"കുട്ടിയുടെ / പങ്കാളിയുടെ പൂർണ്ണ പേര്", childDobLabel:"കുട്ടിയുടെ / പങ്കാളിയുടെ ജനനത്തീയതി", confirmGuardianConsent:"രക്ഷിതാവിന്റെ സമ്മതം സ്ഥിരീകരിക്കുക", guardianConsentCompleted:"രക്ഷിതാവിന്റെ സമ്മതം വിജയകരമായി പൂർത്തിയായി.", yourRegistrationProgress:"നിങ്ങളുടെ രജിസ്ട്രേഷൻ പുരോഗതി", guardianDetailsStep:"രക്ഷിതാവിന്റെ വിവരങ്ങൾ", registerEyebrow:"വിദ്യാർത്ഥി / രക്ഷിതാവ് സുരക്ഷിത രജിസ്ട്രേഷൻ", registerTitle:"നിങ്ങളുടെ മത്സര എൻട്രി ആരംഭിക്കുക.", registerNoticeTitle:"ഇന്ത്യയിൽ ഉള്ളവർക്ക് മാത്രം · മുൻകൂർ ₹399 + രജിസ്ട്രേഷൻ ₹799 · ആകെ ₹1,198", registerIntro:"അന്താരാഷ്ട്ര നിലവാരവും നീതിയുക്തമായ മത്സര തത്വങ്ങളും പാലിച്ചാണ് ഈ മത്സരം നടത്തുന്നത്. നിലവിൽ ഇന്ത്യയിൽ ഉള്ളവർക്ക് മാത്രമേ രജിസ്റ്റർ ചെയ്ത് പങ്കെടുക്കാനാകൂ. ഇന്ത്യൻ 10 അക്ക മൊബൈൽ നമ്പർ (+91) ആവശ്യമാണ്. ഫീസ് INR-ൽ ഇന്ത്യൻ UPI വഴി അടയ്ക്കണം; എല്ലാ സമയങ്ങളും IST ആണ്.", registerPayment:"ആദ്യം രജിസ്ട്രേഷനും രക്ഷിതാവിന്റെ പരിശോധനയും പൂർത്തിയാക്കുക. തിരികെ നൽകാത്ത ₹399 മുൻകൂർ തുക അടയ്ക്കുക; ഹാൾ ടിക്കറ്റ് നൽകുന്നതിന് മുമ്പ് ബാക്കി ₹799 രജിസ്ട്രേഷൻ ഫീസ് അടയ്ക്കണം. ആകെ ഫീസ്: ₹1,198.", registerDates:"രജിസ്ട്രേഷൻ 9 ജനുവരി 2027 രാത്രി 11:59 IST-ന് അവസാനിക്കും · പ്രായപരിധി തീയതി 26 ജനുവരി 2027 · മത്സരം: 14 ഫെബ്രുവരി 2027.", step1:"ഘട്ടം 1 · പങ്കാളിയുടെ വിവരങ്ങൾ", participantName:"വിദ്യാർത്ഥി / പങ്കാളിയുടെ പൂർണ്ണ പേര്", enterName:"പൂർണ്ണ പേര് നൽകുക", indianMobile:"ഇന്ത്യൻ മൊബൈൽ നമ്പർ · 10 അക്കങ്ങൾ", completedAge:"പ്രായം (പൂർത്തിയായ വർഷങ്ങളിൽ)", participantAge:"പങ്കാളിയുടെ പ്രായം", emailAddress:"ഇമെയിൽ വിലാസം", contactConsent:"രജിസ്ട്രേഷൻ, ലോഗിൻ സഹായത്തിനായി ഈ വിവരങ്ങൾ ഉപയോഗിച്ച് VATTAMS സംഘം എന്നെ ബന്ധപ്പെടാൻ ഞാൻ സമ്മതിക്കുന്നു.", saving:"വിവരങ്ങൾ സംരക്ഷിക്കുന്നു…", saveContinue:"വിവരങ്ങൾ സംരക്ഷിച്ച് തുടരുക →", leadPurpose:"രജിസ്ട്രേഷൻ, ലോഗിൻ സഹായത്തിനായി മാത്രമാണ് ഈ വിവരങ്ങൾ ഉപയോഗിക്കുന്നത്. ഇത് പൂർണ്ണ രജിസ്ട്രേഷൻ അല്ല; ഈ ഘട്ടത്തിൽ പണമടയ്ക്കേണ്ടതില്ല.", step2:"ഘട്ടം 2 · സൈൻ ഇൻ", savedSecurely:"നിങ്ങളുടെ ബന്ധപ്പെടാനുള്ള വിവരങ്ങൾ സുരക്ഷിതമായി സംരക്ഷിച്ചു. ലോഗിൻ പ്രശ്നമുണ്ടെങ്കിൽ മത്സരസംഘത്തിന് സഹായിക്കാം.", continueSignIn:"പങ്കാളി / രക്ഷിതാവ് സൈൻ ഇൻ തുടരുക →", enquiryRef:"അന്വേഷണ റഫറൻസ്", signedInAs:"ഘട്ടം 2 · സൈൻ ഇൻ ചെയ്തത്", chooseStep:"ഈ അക്കൗണ്ടിനുള്ള ശരിയായ ഘട്ടം തിരഞ്ഞെടുക്കുക.", studentRequest:"വിദ്യാർത്ഥിയുടെ അഭ്യർത്ഥന", guardianConsent:"രക്ഷിതാവിന്റെ സമ്മതം", competitionCode:"മത്സര കോഡ്", officialCode:"ഔദ്യോഗിക മത്സര കോഡ്", guardianEmail:"മാതാപിതാവ് / രക്ഷിതാവിന്റെ ഇമെയിൽ", creatingRequest:"സുരക്ഷിത അഭ്യർത്ഥന സൃഷ്ടിക്കുന്നു…", createRequest:"രക്ഷിതാവിന്റെ സമ്മത അഭ്യർത്ഥന സൃഷ്ടിക്കുക", requestPurpose:"ഈ ഘട്ടത്തിൽ വിദ്യാർത്ഥിയുടെ അക്കൗണ്ട് റഫറൻസും രക്ഷിതാവിന്റെ ഇമെയിലും മാത്രമേ സൂക്ഷിക്കൂ. പങ്കാളിയുടെ പേരോ ജനനത്തീയതിയോ ശേഖരിക്കില്ല. അഭ്യർത്ഥന 24 മണിക്കൂറിന് ശേഷം കാലഹരണപ്പെടും; രക്ഷിതാവ് പ്രത്യേകം സൈൻ ഇൻ ചെയ്ത് സമ്മതം വായിച്ച ശേഷമേ വിവരങ്ങൾ നൽകൂ.", requestRef:"വിദ്യാർത്ഥി അഭ്യർത്ഥന റഫറൻസ്", pasteUuid:"വിദ്യാർത്ഥി പങ്കിട്ട അഭ്യർത്ഥന UUID ചേർക്കുക", participantNameLabel:"പങ്കാളിയുടെ പേര്", entryName:"എൻട്രിയിൽ കാണിക്കേണ്ട പേര്", dob:"പങ്കാളിയുടെ ജനനത്തീയതി", guardianDeclaration:"ഈ അഭ്യർത്ഥനയിലെ സ്ഥിരീകരിച്ച ഇമെയിൽ ഉപയോഗിക്കുന്ന മാതാപിതാവ് / നിയമപരമായ രക്ഷിതാവാണ് ഞാൻ. സമ്മതസംഗ്രഹം വായിച്ചു; ഈ മത്സരത്തിനായി നൽകുന്ന വിവരങ്ങൾ പ്രോസസ്സ് ചെയ്യാൻ അനുമതി നൽകുന്നു.", confirmingConsent:"സമ്മതം സ്ഥിരീകരിക്കുന്നു…", confirmConsent:"രക്ഷിതാവിന്റെ സമ്മതം സ്ഥിരീകരിക്കുക", consentSummary:"രക്ഷിതാവിന്റെ സമ്മതസംഗ്രഹം", consentSummaryText:"ഈ പങ്കാളിയുടെ മാതാപിതാവോ നിയമപരമായ രക്ഷിതാവോ ആണെന്ന് സ്ഥിരീകരിക്കുന്നു. പ്രസിദ്ധീകരിച്ച നിയമങ്ങളും സ്വകാര്യതാ അറിയിപ്പും അനുസരിച്ച് രജിസ്ട്രേഷൻ, പ്രായയോഗ്യത പരിശോധന, സഹായം, മത്സരനിർവഹണം എന്നിവയ്ക്കായി വിവരങ്ങൾ പ്രോസസ്സ് ചെയ്യാൻ VATTAMS International Abacus Competition-ന് അനുമതി നൽകുന്നു.", consentVersion:"സമ്മതം / നിയമ പതിപ്പ്", serverVersion:"പതിപ്പ് സർവർ പരിശോധിക്കും", guardianEmailMatch:"നിങ്ങളുടെ സൈൻ-ഇൻ ഇമെയിൽ അഭ്യർത്ഥനയിലെ രക്ഷിതാവിന്റെ ഇമെയിലുമായി കൃത്യമായി പൊരുത്തപ്പെടണം. പൊതു രജിസ്ട്രേഷൻ തുറക്കുന്നതിന് മുമ്പ് പൂർണ്ണ സ്വകാര്യതാ അറിയിപ്പും അന്തിമ സമ്മതവാചകവും പ്രസിദ്ധീകരിക്കണം. സ്ഥിരീകരണത്തിനു ശേഷം എൻട്രി യോഗ്യതാ പരിശോധനയിലേക്ക് പോകും; പരീക്ഷാ പ്രവേശനം ലഭിക്കില്ല.", allPaymentsVerified:"മത്സരത്തിനുള്ള എല്ലാ പേയ്മെന്റുകളും സ്ഥിരീകരിച്ചു. ഹാൾ ടിക്കറ്റ് മത്സരസംഘം പുറത്തിറക്കും.", eligibilityWaiting:"മുൻകൂർ പേയ്മെന്റ് സ്ഥിരീകരിച്ചു. യോഗ്യത അംഗീകരിച്ച ശേഷം ബാക്കി പേയ്മെന്റ് ലഭ്യമാകും.", paymentUnderReview:"പേയ്മെന്റ് റഫറൻസ് അഡ്മിൻ പരിശോധനയ്ക്കായി കാത്തിരിക്കുന്നു.", refreshStatus:"രജിസ്ട്രേഷൻ നില പുതുക്കുക", guardianSwitchAction:"സൈൻ ഔട്ട് ചെയ്ത് രക്ഷിതാവായി തുടരുക", guardianAccountInstructions:"രക്ഷിതാവ് മത്സര അഡ്മിൻ സൃഷ്ടിച്ച സജീവ Guardian അക്കൗണ്ട് ഉപയോഗിക്കണം. അതിലെ രജിസ്റ്റർ ചെയ്ത ഇമെയിൽ മുകളിൽ നൽകിയതുമായി പൊരുത്തപ്പെടണം. അക്കൗണ്ട് ഇല്ലെങ്കിൽ ആദ്യം അഡ്മിനെ ബന്ധപ്പെടുക.", batchSelectionHelp:"നിങ്ങൾ തിരഞ്ഞെടുക്കുന്ന ബാച്ച് രജിസ്ട്രേഷനിലേക്ക് അനുവദിക്കും. സമയം IST.", preferredBatchLabel:"മുൻഗണന ബാച്ച്", requestCreated:"അഭ്യർത്ഥന സൃഷ്ടിച്ചു. റഫറൻസ് രക്ഷിതാവുമായി പങ്കിടുക. അവർ അതേ ഇമെയിൽ ഉപയോഗിച്ച് സൈൻ ഇൻ ചെയ്ത് സമ്മതം നൽകണം.", consentRecorded:"രക്ഷിതാവിന്റെ സമ്മതം രേഖപ്പെടുത്തി. രജിസ്ട്രേഷൻ യോഗ്യതാ പരിശോധന കാത്തിരിക്കുന്നു.", noRegistrationRef:"സമ്മതം ലഭിച്ചു, പക്ഷേ രജിസ്ട്രേഷൻ റഫറൻസ് ലഭിച്ചില്ല. പണമടയ്ക്കുന്നതിന് മുമ്പ് സഹായസംഘത്തെ ബന്ധപ്പെടുക.", requestReference:"അഭ്യർത്ഥന റഫറൻസ്", consentVersionLabel:"സമ്മത പതിപ്പ്", serviceUnavailable:"പ്രത്യേക Abacus Supabase URL, publishable key എന്നിവ ക്രമീകരിക്കുന്നതുവരെ രജിസ്ട്രേഷൻ സേവനം ലഭ്യമല്ല.", configRequired:"ഡിപ്ലോയ്മെന്റ് ക്രമീകരണം ആവശ്യമാണ്", opensAt:"രജിസ്ട്രേഷൻ 29 ഡിസംബർ 2026 രാത്രി 12:00 IST-ന് തുറക്കും", locked:"അർദ്ധരാത്രിവരെ രജിസ്ട്രേഷൻ വിവരങ്ങളും ₹399 മുൻകൂർ പേയ്മെന്റും ലോക്ക് ചെയ്തിരിക്കുന്നു. തുറന്ന ശേഷം മടങ്ങിവരുക.", saveFailed:"നിങ്ങളുടെ വിവരങ്ങൾ സംരക്ഷിച്ചതായി സ്ഥിരീകരിച്ചിട്ടില്ല. വീണ്ടും ശ്രമിക്കുക.", detailsSaved:"നിങ്ങളുടെ ബന്ധപ്പെടാനുള്ള വിവരങ്ങൾ സംരക്ഷിച്ചു. സൈൻ ഇൻ തുടരുക.", connectionSave:"വിവരങ്ങൾ സംരക്ഷിക്കാനായില്ല. കണക്ഷൻ പരിശോധിക്കുക.", missingRequest:"രജിസ്ട്രേഷൻ സേവനം അഭ്യർത്ഥന റഫറൻസ് നൽകിയില്ല. വീണ്ടും ശ്രമിക്കുക.", requestFailed:"രജിസ്ട്രേഷൻ അഭ്യർത്ഥന പരാജയപ്പെട്ടു. കണക്ഷൻ പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.", consentFailed:"രക്ഷിതാവിന്റെ സമ്മതം പരാജയപ്പെട്ടു. കണക്ഷൻ പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.", paymentFailed:"പേയ്മെന്റ് സമർപ്പണം പരാജയപ്പെട്ടു. കണക്ഷൻ പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.", upiIdLabel:"UPI ID", payNow:"ഇപ്പോൾ ₹399 അടയ്ക്കുക." },
};
const extraTranslations: Record<Language, Record<string, string>> = {
  en: { competitionEyebrow:"R2 CHAMPIONSHIP FORMAT", homeHeroKicker:"INTERNATIONAL-STANDARD FORMAT · INDIA ONLY", adminTempWhatsapp:"A strong temporary password will be generated automatically and shared through WhatsApp after account creation.", adminStaffOnly:"Only Staff and Participant account requests. No approval, configuration, or answer-key permissions.", adminReplaceNote:"Replaces the existing Karthika login with a fresh Admin · Account Creator account. The new password is generated securely and prepared for her WhatsApp number.", adminOpenWhatsapp:"Open WhatsApp credential message →", adminSuperOnly:"Only Super Admin can view the complete account directory.", adminRefreshAccounts:"Tap “View / Refresh all user accounts” to load the account list.", adminWhatsappOnce:"WhatsApp opens with the username and new temporary password. Review and tap Send. This password is shown only once.", adminCreatedDate:"Created:", adminDateUnavailable:"Date unavailable", adminGuardianEmail:"Guardian contact email (for consent matching)", adminStudent:"Student", adminGuardian:"Guardian", adminCompetitionAdmin:"Competition Admin", adminReviewer:"Reviewer", adminSupport:"Support", adminUsernameRule:"Username is derived from the full name. A secure temporary password is generated on the server.", adminNameLabel:"Name:", adminUsernameLabel:"Username:", adminPasswordLabel:"Temporary password:", adminSendWhatsapp:"Send via WhatsApp →", adminReviewSend:"WhatsApp opens with the complete message. Review it and tap Send. Credentials are shown once; save or send them before leaving this page.", adminExistingCompetition:"Existing competition ID (leave blank to create)", adminCompetitionUuid:"UUID for an existing competition", adminDraftAgeBand:"The example age band is a draft placeholder only. Replace it with competition-owner-approved age boundaries before saving. Saving creates a draft; it does not open registration.", adminSavingSecure:"Saving securely…", adminSelectAnswer:"Select one answer", adminYourAnswer:"Your answer", examIncomplete:"The exam service returned an incomplete session.", examRestored:"Exam session restored. Your official deadline is controlled by the competition server.", examStartFailed:"Unable to start the exam.", examOfflineRead:"Saved offline responses could not be read. Keep this tab open and contact support before continuing.", examSavedLocal:"Device storage is full. Your latest response may not survive a refresh.", examSavedServer:"All current answers are saved on the competition server.", examAutosaveFailed:"Autosave failed; your local queue is retained.", examTimeUpSending:"Time is up. Sending saved answers to the competition server…", examExpiredModeration:"Time expired. Your attempt was submitted to the competition server for moderation.", examAutoSubmitFailed:"Automatic submission could not be confirmed. Reconnect and contact competition support.", examConfirmSubmit:"Submit your answers now? You cannot change them after submission.", examReceivedModeration:"Your submission has been received. Results remain withheld until official moderation.", examSubmitFailed:"Submission failed. Your saved responses remain available for retry.", examAuthNotConfigured:"The dedicated competition authentication connection is not configured in this deployment.", examParticipant:"PARTICIPANT", examEligibility:"Eligibility:", examRegistration:"Registration:", examStarts:"Starts:", examScheduleTBA:"Schedule to be announced", examServerListNote:"This list is generated by the server for your signed-in account only. The exam engine independently rechecks all eligibility and timing rules when you start.", examDeadline:"Server deadline:", examAttempt:"Attempt:", examDeadlinePassed:"The displayed deadline has passed. Editing and submission are disabled; reconnect to let the server finalize the attempt state.", examLocalPending:"Local pending answers are kept on this device during network interruptions. Server confirmation is required before they count as saved.", homeEyebrow:"VATTAMS · SOROBAN CHALLENGE", homeJourney:"YOUR CHAMPIONSHIP JOURNEY", homeTitle:"Compete with confidence.", homeStatus:"Registration requires competition setup", homeRegister:"Register", homeRegisterText:"Create your competition profile with student and guardian details where required.", homeVerify:"Get verified", homeVerifyText:"Our competition team checks age-group eligibility and registration status.", homeChallenge:"Take the challenge", homeChallengeText:"Join your scheduled timed attempt. Your progress is designed for secure saving and recovery.", homeResults:"View results", homeResultsText:"Scores are checked and approved before results and certificates are published.", homeIntegrity:"Competition integrity first", homeIntegrityText:"Official question papers and answer keys are not displayed here. The live exam, scoring and registration services will be enabled only after backend security and content-review checks pass.", homeRegistrationInfo:"Registration information", homeProofSoroban:"Authentic Soroban", homeProofOnline:"Scheduled challenge", homeProofSecure:"Verified results", homeMethod:"JAPANESE METHOD", homePortal:"COMPETITION PORTAL", homeUpper:"Upper bead · value 5", homeLower:"Lower beads · value 1 each", homeCount:"COUNT", homeCalculate:"CALCULATE", homeExcel:"EXCEL", languageLabel:"Language / மொழி", homeAria:"VATTAMS Abacus home", homeFooter:"Independent online competition platform", competitionTitle:"Age-wise challenge schedule", competitionNotice:"India-only participation · Registration opens 29 December 2026 at 12:00 AM IST", competitionIntro:"International-standard competition format; entries are accepted only from participants in India. Indian mobile number (+91), INR payment and IST schedule apply.", competitionFee:"Pre-booking payment opens 29 December at 12:00 AM IST. Total fee: ₹1,198 · ₹399 pre-booking · ₹799 balance before hall ticket.", competitionDates:"Last date: 9 January 2027, 11:59 PM IST · Age cutoff: 26 January 2027 · Championship: 14 February 2027.", batchTimes:"Batch timings · 14 February 2027 (IST)", ageQuestions:"Each age band receives 30 questions. The durations below follow the R2 pilot timing record.", batchLabel:"BATCH", questionsLabel:"QUESTIONS", upToAge8:"Up to age 8", agesLabel:"Ages", minutesShort:"min", secondsShort:"sec", approvedOnly:"Only approved registrations receive an attempt.", serverTiming:"The server authorises the start time and deadline.", noKeys:"Questions are delivered without answer keys or scoring data.", recoverAnswers:"Responses are saved and can recover after a network interruption.", finalSubmit:"Final submission is locked and scored on the server.", resultsModerated:"Results are published only after moderation and approval.", noExam:"No live exam is open yet · timings are pilot-based", helpEyebrow:"FAIR PLAY & SUPPORT", helpTitle:"Rules and participant support", helpIntro:"This is an international-standard competition format, currently operated for participants in India only. An Indian 10-digit mobile number (+91) is required for registration support. Fees are in INR, payments use the stated Indian UPI method, and all schedules follow IST.", helpRules:"Competition-specific dates, fees, age bands, permitted devices, accessibility arrangements and attempt rules will be published in the approved official rules before registration opens.", helpPrivacy:"Do not share passwords, one-time codes or private answer materials with anyone claiming to provide competition support.", accountEyebrow:"PARTICIPANT ACCESS", accountTitle:"Username and password sign in", accountConnection:"Supabase connection required", accountSigned:"Your account is signed in. Registration eligibility and exam access still require admin approval.", signOut:"Sign out", username:"Username", password:"Password", usernamePlaceholder:"Your username", passwordPlaceholder:"Password provided by admin", signIn:"Sign in", signingIn:"Signing in…", accountPolicy:"Accounts are created and issued directly by the competition admin. Public sign-up is disabled.", signedInOk:"Signed in successfully.", signedOut:"Signed out.", signOutFailed:"Could not sign out. Please try again.", invalidLogin:"Username or password is incorrect, or the account is inactive.", examEyebrow:"LIVE COMPETITION · PARTICIPANT EXAM ROOM", examTitle:"Official Soroban challenge", examAuth:"Competition exam authentication is not configured in this release.", examSignIn:"Sign in with your verified participant account before entering the exam room.", examGoSignIn:"Go to secure sign in", examList:"Your registered competitions", examLoading:"Loading your secure competition list…", examEmpty:"No confirmed competition entries are linked to this account yet. Your entry must be confirmed and eligibility approved before an exam appears here.", examStart:"Start / resume exam", examClosed:"Not open for exam", examSave:"Save now", examSubmit:"Submit final answers", examSubmitting:"Submitting…", examSubmitted:"Submitted", examOffline:"Offline · answers queued", examConnected:"Connected" },
  ta: { competitionEyebrow:"R2 சாம்பியன்ஷிப் முறை", homeHeroKicker:"சர்வதேச தரப் போட்டி முறை · இந்தியா மட்டும்", adminTempWhatsapp:"A strong temporary password will be generated automatically and shared through WhatsApp after account creation.", adminStaffOnly:"Only Staff and Participant account requests. No approval, configuration, or answer-key permissions.", adminReplaceNote:"Replaces the existing Karthika login with a fresh Admin · Account Creator account. The new password is generated securely and prepared for her WhatsApp number.", adminOpenWhatsapp:"Open WhatsApp credential message →", adminSuperOnly:"Only Super Admin can view the complete account directory.", adminRefreshAccounts:"Tap “View / Refresh all user accounts” to load the account list.", adminWhatsappOnce:"WhatsApp opens with the username and new temporary password. Review and tap Send. This password is shown only once.", adminCreatedDate:"Created:", adminDateUnavailable:"Date unavailable", adminGuardianEmail:"Guardian contact email (for consent matching)", adminStudent:"Student", adminGuardian:"Guardian", adminCompetitionAdmin:"Competition Admin", adminReviewer:"Reviewer", adminSupport:"Support", adminUsernameRule:"Username is derived from the full name. A secure temporary password is generated on the server.", adminNameLabel:"Name:", adminUsernameLabel:"Username:", adminPasswordLabel:"Temporary password:", adminSendWhatsapp:"Send via WhatsApp →", adminReviewSend:"WhatsApp opens with the complete message. Review it and tap Send. Credentials are shown once; save or send them before leaving this page.", adminExistingCompetition:"Existing competition ID (leave blank to create)", adminCompetitionUuid:"UUID for an existing competition", adminDraftAgeBand:"The example age band is a draft placeholder only. Replace it with competition-owner-approved age boundaries before saving. Saving creates a draft; it does not open registration.", adminSavingSecure:"Saving securely…", adminSelectAnswer:"Select one answer", adminYourAnswer:"Your answer", examIncomplete:"தேர்வு சேவையிலிருந்து முழுமையற்ற அமர்வு கிடைத்தது.", examRestored:"தேர்வு அமர்வு மீட்டெடுக்கப்பட்டது. அதிகாரப்பூர்வ காலக்கெடுவை போட்டி சர்வர் நிர்ணயிக்கிறது.", examStartFailed:"தேர்வைத் தொடங்க முடியவில்லை.", examOfflineRead:"ஆஃப்லைனில் சேமித்த பதில்களைப் படிக்க முடியவில்லை. இந்தப் பக்கத்தைத் திறந்தே வைத்து, தொடர்வதற்கு முன் உதவிக் குழுவைத் தொடர்புகொள்ளவும்.", examSavedLocal:"சாதனச் சேமிப்பிடம் நிரம்பியுள்ளது. பக்கத்தை மீண்டும் திறந்தால் சமீபத்திய பதில் கிடைக்காமல் போகலாம்.", examSavedServer:"தற்போதைய பதில்கள் அனைத்தும் போட்டி சர்வரில் சேமிக்கப்பட்டுள்ளன.", examAutosaveFailed:"தானியங்கிச் சேமிப்பு தோல்வியடைந்தது; சாதனத்தில் உள்ள பதில்கள் பாதுகாக்கப்பட்டுள்ளன.", examTimeUpSending:"நேரம் முடிந்தது. சேமித்த பதில்கள் போட்டி சர்வருக்கு அனுப்பப்படுகின்றன…", examExpiredModeration:"நேரம் முடிந்தது. உங்கள் முயற்சி சரிபார்ப்புக்காக போட்டி சர்வருக்கு சமர்ப்பிக்கப்பட்டது.", examAutoSubmitFailed:"தானியங்கி சமர்ப்பிப்பை உறுதிப்படுத்த முடியவில்லை. மீண்டும் இணைய்ந்து போட்டி உதவிக் குழுவைத் தொடர்புகொள்ளவும்.", examConfirmSubmit:"உங்கள் பதில்களை இப்போது சமர்ப்பிக்கவா? சமர்ப்பித்த பிறகு மாற்ற முடியாது.", examReceivedModeration:"உங்கள் சமர்ப்பிப்பு பெறப்பட்டது. அதிகாரப்பூர்வ மதிப்பாய்வு முடியும் வரை முடிவுகள் வெளியிடப்படாது.", examSubmitFailed:"சமர்ப்பிப்பு தோல்வியடைந்தது. மீண்டும் முயற்சிக்க உங்கள் பதில்கள் சேமிக்கப்பட்டுள்ளன.", examAuthNotConfigured:"இந்த வெளியீட்டில் போட்டிக்கான தனிப்பட்ட அங்கீகார இணைப்பு அமைக்கப்படவில்லை.", examParticipant:"பங்கேற்பாளர்", examEligibility:"தகுதி:", examRegistration:"பதிவு:", examStarts:"தொடக்கம்:", examScheduleTBA:"அட்டவணை பின்னர் அறிவிக்கப்படும்", examServerListNote:"இந்தப் பட்டியல் உள்நுழைந்த உங்கள் கணக்கிற்காக மட்டுமே சர்வரால் உருவாக்கப்படுகிறது. தேர்வைத் தொடங்கும்போது தகுதி மற்றும் நேர விதிகளைத் தேர்வு அமைப்பு மீண்டும் சரிபார்க்கும்.", examDeadline:"சர்வர் காலக்கெடு:", examAttempt:"முயற்சி:", examDeadlinePassed:"காட்டப்படும் காலக்கெடு முடிந்துவிட்டது. திருத்தமும் சமர்ப்பிப்பும் முடக்கப்பட்டுள்ளன; மீண்டும் இணைய்ந்து சர்வர் முயற்சியை இறுதிப்படுத்த அனுமதிக்கவும்.", examLocalPending:"இணையத் தடையின்போது நிலுவைப் பதில்கள் இந்தச் சாதனத்தில் வைக்கப்படும். சேமிக்கப்பட்டதாகக் கருத சர்வர் உறுதிப்படுத்தல் தேவை.", homeEyebrow:"VATTAMS · சொரோபன் சவால்", homeJourney:"உங்கள் சாம்பியன்ஷிப் பயணம்", homeTitle:"நம்பிக்கையுடன் போட்டியிடுங்கள்.", homeStatus:"போட்டிப் பதிவு அமைப்பு தேவை", homeRegister:"பதிவு", homeRegisterText:"தேவையான இடங்களில் மாணவர் மற்றும் பெற்றோர் விவரங்களுடன் போட்டி சுயவிவரத்தை உருவாக்குங்கள்.", homeVerify:"சரிபார்ப்பு", homeVerifyText:"வயது பிரிவு தகுதி மற்றும் பதிவின் நிலையை போட்டிக் குழு சரிபார்க்கும்.", homeChallenge:"சவாலில் பங்கேற்கவும்", homeChallengeText:"ஒதுக்கப்பட்ட நேரத்தில் தேர்வை எழுதுங்கள். உங்கள் முன்னேற்றம் பாதுகாப்பாகச் சேமிக்கப்பட்டு மீட்டெடுக்கப்படும்.", homeResults:"முடிவுகளைப் பார்க்கவும்", homeResultsText:"முடிவுகள் மற்றும் சான்றிதழ்கள் வெளியிடுவதற்கு முன் மதிப்பெண்கள் சரிபார்க்கப்பட்டு ஒப்புதல் பெறும்.", homeIntegrity:"போட்டி நேர்மையே முதன்மை", homeIntegrityText:"அதிகாரப்பூர்வ வினாத்தாள்கள் மற்றும் விடைக்குறிப்புகள் இங்கு காட்டப்படாது. பாதுகாப்பு மற்றும் உள்ளடக்கச் சரிபார்ப்பு முடிந்த பிறகே நேரடித் தேர்வு, மதிப்பீடு, பதிவு சேவைகள் இயக்கப்படும்.", homeRegistrationInfo:"பதிவு விவரங்கள்", homeProofSoroban:"உண்மையான சொரோபன்", homeProofOnline:"அட்டவணைப்படி போட்டி", homeProofSecure:"சரிபார்க்கப்பட்ட முடிவுகள்", homeMethod:"ஜப்பானிய முறை", homePortal:"போட்டித் தளம்", homeUpper:"மேல் மணி · மதிப்பு 5", homeLower:"கீழ் மணிகள் · ஒவ்வொன்றும் 1", homeCount:"எண்ணு", homeCalculate:"கணக்கிடு", homeExcel:"சிறந்து விளங்கு", languageLabel:"மொழி", homeAria:"VATTAMS அபாகஸ் முகப்பு", homeFooter:"சுயாதீன ஆன்லைன் போட்டித் தளம்", competitionTitle:"வயதுக்கேற்ற போட்டி அட்டவணை", competitionNotice:"இந்தியாவில் உள்ளவர்களுக்கு மட்டும் · பதிவு 29 டிசம்பர் 2026 அதிகாலை 12:00 IST தொடங்கும்", competitionIntro:"சர்வதேச தரத்திலான போட்டி முறை. இந்தியாவில் உள்ளவர்கள் மட்டுமே பங்கேற்கலாம். இந்திய மொபைல் எண் (+91), INR கட்டணம், IST நேரம் பொருந்தும்.", competitionFee:"முன்பதிவு கட்டணம் 29 டிசம்பர் அதிகாலை 12:00 IST தொடங்கும். மொத்தம் ₹1,198 · முன்பணம் ₹399 · ஹால் டிக்கெட்டுக்கு முன் மீதி ₹799.", competitionDates:"கடைசி நாள்: 9 ஜனவரி 2027, இரவு 11:59 IST · வயது கணக்கீட்டு தேதி: 26 ஜனவரி 2027 · போட்டி: 14 பிப்ரவரி 2027.", batchTimes:"பேட்ச் நேரங்கள் · 14 பிப்ரவரி 2027 (IST)", ageQuestions:"ஒவ்வொரு வயது பிரிவிலும் 30 கேள்விகள். கீழே உள்ள நேரங்கள் R2 சோதனை அட்டவணைப்படி.", batchLabel:"பேட்ச்", questionsLabel:"கேள்விகள்", upToAge8:"8 வயது வரை", agesLabel:"வயது", minutesShort:"நிமி", secondsShort:"வி", approvedOnly:"அனுமதி பெற்ற பதிவுகளுக்கு மட்டுமே தேர்வு வாய்ப்பு.", serverTiming:"தொடக்க நேரம் மற்றும் முடிவு நேரத்தை சர்வர் நிர்ணயிக்கும்.", noKeys:"விடைகள் அல்லது மதிப்பீட்டு விவரங்கள் இல்லாமல் கேள்விகள் வழங்கப்படும்.", recoverAnswers:"இணையத் தடங்கலுக்குப் பிறகும் பதில்களை மீட்டெடுக்கலாம்.", finalSubmit:"இறுதி சமர்ப்பிப்பு சர்வரில் பூட்டப்பட்டு மதிப்பிடப்படும்.", resultsModerated:"சரிபார்ப்பு மற்றும் ஒப்புதலுக்குப் பிறகே முடிவுகள் வெளியிடப்படும்.", noExam:"நேரடி தேர்வு இன்னும் திறக்கப்படவில்லை · நேரங்கள் சோதனை அடிப்படையிலானவை", helpEyebrow:"நேர்மை & உதவி", helpTitle:"விதிமுறைகள் மற்றும் பங்கேற்பாளர் உதவி", helpIntro:"இது சர்வதேச தரத்திலான போட்டி முறை; தற்போது இந்தியாவில் உள்ளவர்களுக்கு மட்டுமே நடத்தப்படுகிறது. பதிவுக்கு இந்திய 10 இலக்க மொபைல் எண் (+91) அவசியம். கட்டணம் INR-ல், குறிப்பிட்ட இந்திய UPI மூலம்; நேரங்கள் IST.", helpRules:"போட்டி தேதி, கட்டணம், வயது பிரிவுகள், அனுமதிக்கப்பட்ட சாதனங்கள், அணுகல் வசதிகள் மற்றும் முயற்சி விதிகள் அதிகாரப்பூர்வ விதிகளில் வெளியிடப்படும்.", helpPrivacy:"போட்டி உதவி எனக் கூறுபவர்களிடமும் கடவுச்சொல், OTP அல்லது தனிப்பட்ட விடைப் பொருட்களைப் பகிர வேண்டாம்.", accountEyebrow:"பங்கேற்பாளர் அணுகல்", accountTitle:"பயனர்பெயர் மற்றும் கடவுச்சொல் உள்நுழைவு", accountConnection:"Supabase இணைப்பு தேவை", accountSigned:"உங்கள் கணக்கு உள்நுழைந்துள்ளது. பதிவு தகுதி மற்றும் தேர்வு அணுகலுக்கு நிர்வாகி ஒப்புதல் தேவை.", signOut:"வெளியேறு", username:"பயனர்பெயர்", password:"கடவுச்சொல்", usernamePlaceholder:"உங்கள் பயனர்பெயர்", passwordPlaceholder:"நிர்வாகி வழங்கிய கடவுச்சொல்", signIn:"உள்நுழை", signingIn:"உள்நுழைகிறது…", accountPolicy:"கணக்குகளை போட்டி நிர்வாகி மட்டுமே உருவாக்கி வழங்குவார். பொது பதிவு இல்லை.", signedInOk:"வெற்றிகரமாக உள்நுழைந்தீர்கள்.", signedOut:"வெளியேறிவிட்டீர்கள்.", signOutFailed:"வெளியேற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.", invalidLogin:"பயனர்பெயர் அல்லது கடவுச்சொல் தவறு; அல்லது கணக்கு செயலற்றது.", examEyebrow:"நேரலை போட்டி · பங்கேற்பாளர் தேர்வு அறை", examTitle:"அதிகாரப்பூர்வ சொரோபன் சவால்", examAuth:"இந்த வெளியீட்டில் போட்டிக்கான அங்கீகார இணைப்பு அமைக்கப்படவில்லை.", examSignIn:"தேர்வு அறைக்குச் செல்ல சரிபார்க்கப்பட்ட பங்கேற்பாளர் கணக்கில் உள்நுழையவும்.", examGoSignIn:"பாதுகாப்பான உள்நுழைவுக்குச் செல்லவும்", examList:"உங்கள் பதிவு செய்யப்பட்ட போட்டிகள்", examLoading:"உங்கள் பாதுகாப்பான போட்டிப் பட்டியல் ஏற்றப்படுகிறது…", examEmpty:"இந்தக் கணக்குடன் உறுதிப்படுத்தப்பட்ட போட்டிப் பதிவு இணைக்கப்படவில்லை. தேர்வு தோன்றுவதற்கு முன் தகுதி ஒப்புதல் தேவை.", examStart:"தேர்வைத் தொடங்கு / தொடரவும்", examClosed:"தேர்வு இன்னும் திறக்கப்படவில்லை", examSave:"இப்போது சேமி", examSubmit:"இறுதி விடைகளைச் சமர்ப்பி", examSubmitting:"சமர்ப்பிக்கிறது…", examSubmitted:"சமர்ப்பிக்கப்பட்டது", examOffline:"இணையமில்லை · பதில்கள் வரிசையில் உள்ளன", examConnected:"இணைக்கப்பட்டுள்ளது" },
  hi: { competitionEyebrow:"R2 प्रतियोगिता प्रारूप", homeHeroKicker:"अंतरराष्ट्रीय मानक प्रारूप · केवल भारत", adminTempWhatsapp:"A strong temporary password will be generated automatically and shared through WhatsApp after account creation.", adminStaffOnly:"Only Staff and Participant account requests. No approval, configuration, or answer-key permissions.", adminReplaceNote:"Replaces the existing Karthika login with a fresh Admin · Account Creator account. The new password is generated securely and prepared for her WhatsApp number.", adminOpenWhatsapp:"Open WhatsApp credential message →", adminSuperOnly:"Only Super Admin can view the complete account directory.", adminRefreshAccounts:"Tap “View / Refresh all user accounts” to load the account list.", adminWhatsappOnce:"WhatsApp opens with the username and new temporary password. Review and tap Send. This password is shown only once.", adminCreatedDate:"Created:", adminDateUnavailable:"Date unavailable", adminGuardianEmail:"Guardian contact email (for consent matching)", adminStudent:"Student", adminGuardian:"Guardian", adminCompetitionAdmin:"Competition Admin", adminReviewer:"Reviewer", adminSupport:"Support", adminUsernameRule:"Username is derived from the full name. A secure temporary password is generated on the server.", adminNameLabel:"Name:", adminUsernameLabel:"Username:", adminPasswordLabel:"Temporary password:", adminSendWhatsapp:"Send via WhatsApp →", adminReviewSend:"WhatsApp opens with the complete message. Review it and tap Send. Credentials are shown once; save or send them before leaving this page.", adminExistingCompetition:"Existing competition ID (leave blank to create)", adminCompetitionUuid:"UUID for an existing competition", adminDraftAgeBand:"The example age band is a draft placeholder only. Replace it with competition-owner-approved age boundaries before saving. Saving creates a draft; it does not open registration.", adminSavingSecure:"Saving securely…", adminSelectAnswer:"Select one answer", adminYourAnswer:"Your answer", examIncomplete:"परीक्षा सेवा से अधूरा सत्र मिला।", examRestored:"परीक्षा सत्र बहाल हुआ। आधिकारिक समय-सीमा प्रतियोगिता सर्वर तय करता है।", examStartFailed:"परीक्षा शुरू नहीं हो सकी।", examOfflineRead:"ऑफ़लाइन सहेजे गए उत्तर पढ़े नहीं जा सके। इस टैब को खुला रखें और आगे बढ़ने से पहले सहायता से संपर्क करें।", examSavedLocal:"डिवाइस स्टोरेज भर गया है। रिफ्रेश करने पर आपका नवीनतम उत्तर सुरक्षित न रहे।", examSavedServer:"सभी मौजूदा उत्तर प्रतियोगिता सर्वर पर सहेजे गए हैं।", examAutosaveFailed:"स्वतः सहेजना विफल हुआ; आपके डिवाइस के उत्तर सुरक्षित हैं।", examTimeUpSending:"समय समाप्त। सहेजे गए उत्तर प्रतियोगिता सर्वर को भेजे जा रहे हैं…", examExpiredModeration:"समय समाप्त। आपका प्रयास समीक्षा के लिए प्रतियोगिता सर्वर पर जमा किया गया।", examAutoSubmitFailed:"स्वचालित सबमिशन की पुष्टि नहीं हुई। फिर से कनेक्ट करें और प्रतियोगिता सहायता से संपर्क करें।", examConfirmSubmit:"क्या आप अभी उत्तर जमा करना चाहते हैं? जमा करने के बाद बदलाव नहीं कर सकते।", examReceivedModeration:"आपका सबमिशन प्राप्त हुआ। आधिकारिक समीक्षा तक परिणाम रोके जाएंगे।", examSubmitFailed:"सबमिशन विफल हुआ। आपके सहेजे गए उत्तर दोबारा प्रयास के लिए उपलब्ध हैं।", examAuthNotConfigured:"इस डिप्लॉयमेंट में प्रतियोगिता का अलग प्रमाणीकरण कनेक्शन सेट नहीं है।", examParticipant:"प्रतिभागी", examEligibility:"पात्रता:", examRegistration:"पंजीकरण:", examStarts:"शुरू:", examScheduleTBA:"समय-सारणी घोषित की जाएगी", examServerListNote:"यह सूची केवल आपके लॉग-इन खाते के लिए सर्वर बनाता है। परीक्षा शुरू करते समय पात्रता और समय नियम फिर जाँचे जाते हैं।", examDeadline:"सर्वर की समय-सीमा:", examAttempt:"प्रयास:", examDeadlinePassed:"दिखाई गई समय-सीमा समाप्त हो गई है। संपादन और सबमिशन बंद हैं; सर्वर को प्रयास अंतिम करने देने के लिए फिर कनेक्ट करें।", examLocalPending:"नेटवर्क बाधा के दौरान लंबित उत्तर इस डिवाइस पर रहते हैं। सहेजे गए मानने से पहले सर्वर पुष्टि आवश्यक है।", homeEyebrow:"VATTAMS · सोरोबान चुनौती", homeJourney:"आपकी चैंपियनशिप यात्रा", homeTitle:"आत्मविश्वास के साथ प्रतिस्पर्धा करें।", homeStatus:"प्रतियोगिता पंजीकरण सेटअप आवश्यक", homeRegister:"पंजीकरण", homeRegisterText:"जहाँ आवश्यक हो, विद्यार्थी और अभिभावक विवरण के साथ अपनी प्रतियोगिता प्रोफ़ाइल बनाएँ।", homeVerify:"सत्यापन", homeVerifyText:"हमारी टीम आयु-वर्ग पात्रता और पंजीकरण स्थिति जाँचेगी।", homeChallenge:"चुनौती में भाग लें", homeChallengeText:"निर्धारित समय पर प्रयास करें। आपकी प्रगति सुरक्षित रूप से सहेजी और पुनर्प्राप्त की जा सकती है।", homeResults:"परिणाम देखें", homeResultsText:"परिणाम और प्रमाणपत्र प्रकाशित करने से पहले अंकों की जाँच और स्वीकृति होगी।", homeIntegrity:"प्रतियोगिता की निष्पक्षता सर्वोपरि", homeIntegrityText:"आधिकारिक प्रश्नपत्र और उत्तर कुंजी यहाँ प्रदर्शित नहीं हैं। सुरक्षा और सामग्री समीक्षा पूरी होने के बाद ही परीक्षा, मूल्यांकन और पंजीकरण सेवाएँ चालू होंगी।", homeRegistrationInfo:"पंजीकरण जानकारी", homeProofSoroban:"प्रामाणिक सोरोबान", homeProofOnline:"निर्धारित चुनौती", homeProofSecure:"सत्यापित परिणाम", homeMethod:"जापानी पद्धति", homePortal:"प्रतियोगिता पोर्टल", homeUpper:"ऊपरी मनका · मान 5", homeLower:"निचले मनके · प्रत्येक का मान 1", homeCount:"गिनें", homeCalculate:"गणना करें", homeExcel:"उत्कृष्ट बनें", languageLabel:"भाषा", homeAria:"VATTAMS अबेकस होम", homeFooter:"स्वतंत्र ऑनलाइन प्रतियोगिता मंच", competitionTitle:"आयु-वार प्रतियोगिता समय-सारणी", competitionNotice:"केवल भारत में · पंजीकरण 29 दिसंबर 2026 रात 12:00 IST से", competitionIntro:"अंतरराष्ट्रीय मानकों वाला प्रारूप; केवल भारत के प्रतिभागी प्रवेश कर सकते हैं। भारतीय मोबाइल (+91), INR भुगतान और IST समय लागू हैं।", competitionFee:"अग्रिम भुगतान 29 दिसंबर रात 12:00 IST से। कुल ₹1,198 · अग्रिम ₹399 · हॉल टिकट से पहले शेष ₹799।", competitionDates:"अंतिम तिथि: 9 जनवरी 2027, रात 11:59 IST · आयु कटऑफ: 26 जनवरी 2027 · प्रतियोगिता: 14 फरवरी 2027।", batchTimes:"बैच समय · 14 फरवरी 2027 (IST)", ageQuestions:"हर आयु वर्ग में 30 प्रश्न होंगे। समय R2 पायलट रिकॉर्ड के अनुसार है।", batchLabel:"बैच", questionsLabel:"प्रश्न", upToAge8:"8 वर्ष तक", agesLabel:"आयु", minutesShort:"मिनट", secondsShort:"सेकंड", approvedOnly:"केवल स्वीकृत पंजीकरण को परीक्षा का प्रयास मिलेगा।", serverTiming:"सर्वर प्रारंभ समय और समय-सीमा निर्धारित करता है।", noKeys:"प्रश्नों के साथ उत्तर कुंजी या स्कोरिंग डेटा नहीं दिया जाता।", recoverAnswers:"नेटवर्क बाधित होने पर उत्तर पुनः प्राप्त किए जा सकते हैं।", finalSubmit:"अंतिम उत्तर सर्वर पर लॉक और स्कोर किए जाते हैं।", resultsModerated:"समीक्षा और अनुमोदन के बाद ही परिणाम प्रकाशित होंगे।", noExam:"अभी कोई लाइव परीक्षा खुली नहीं है · समय पायलट पर आधारित", helpEyebrow:"निष्पक्ष खेल और सहायता", helpTitle:"नियम और प्रतिभागी सहायता", helpIntro:"यह अंतरराष्ट्रीय मानकों वाला प्रारूप है, फिलहाल केवल भारत के प्रतिभागियों के लिए। पंजीकरण सहायता हेतु भारतीय 10 अंकों का मोबाइल (+91) आवश्यक है। शुल्क INR में, भारतीय UPI से और समय IST के अनुसार है।", helpRules:"तिथि, शुल्क, आयु समूह, अनुमत उपकरण, सुगम्यता और प्रयास नियम आधिकारिक नियमों में प्रकाशित होंगे।", helpPrivacy:"सहायता का दावा करने वाले किसी भी व्यक्ति को पासवर्ड, OTP या निजी उत्तर सामग्री न दें।", accountEyebrow:"प्रतिभागी प्रवेश", accountTitle:"यूज़रनेम और पासवर्ड से लॉगिन", accountConnection:"Supabase कनेक्शन आवश्यक", accountSigned:"आप लॉगिन हैं। पंजीकरण पात्रता और परीक्षा प्रवेश के लिए व्यवस्थापक की मंज़ूरी आवश्यक है।", signOut:"लॉग आउट", username:"यूज़रनेम", password:"पासवर्ड", usernamePlaceholder:"आपका यूज़रनेम", passwordPlaceholder:"व्यवस्थापक द्वारा दिया गया पासवर्ड", signIn:"लॉगिन", signingIn:"लॉगिन हो रहा है…", accountPolicy:"खाते केवल प्रतियोगिता व्यवस्थापक बनाते और देते हैं। सार्वजनिक साइन-अप बंद है।", signedInOk:"सफलतापूर्वक लॉगिन हुआ।", signedOut:"लॉग आउट हो गया।", signOutFailed:"लॉग आउट नहीं हो सका। कृपया फिर से प्रयास करें।", invalidLogin:"यूज़रनेम या पासवर्ड गलत है, या खाता सक्रिय नहीं है।", examEyebrow:"लाइव प्रतियोगिता · प्रतिभागी परीक्षा कक्ष", examTitle:"आधिकारिक सोरोबान चुनौती", examAuth:"इस डिप्लॉयमेंट में प्रतियोगिता प्रमाणीकरण कनेक्शन कॉन्फ़िगर नहीं है।", examSignIn:"परीक्षा कक्ष में जाने से पहले सत्यापित प्रतिभागी खाते से लॉगिन करें।", examGoSignIn:"सुरक्षित लॉगिन पर जाएँ", examList:"आपकी पंजीकृत प्रतियोगिताएँ", examLoading:"आपकी सुरक्षित प्रतियोगिता सूची लोड हो रही है…", examEmpty:"इस खाते से कोई पुष्ट प्रतियोगिता प्रविष्टि जुड़ी नहीं है। परीक्षा दिखने से पहले पात्रता मंज़ूर होनी चाहिए।", examStart:"परीक्षा शुरू / जारी रखें", examClosed:"परीक्षा अभी उपलब्ध नहीं", examSave:"अभी सहेजें", examSubmit:"अंतिम उत्तर जमा करें", examSubmitting:"जमा हो रहा है…", examSubmitted:"जमा हुआ", examOffline:"ऑफ़लाइन · उत्तर कतार में हैं", examConnected:"कनेक्टेड" },
  te: {}, kn: {}, ml: {}
};
extraTranslations.te = { ...extraTranslations.en,
 competitionEyebrow:"R2 ఛాంపియన్‌షిప్ విధానం", homeHeroKicker:"అంతర్జాతీయ ప్రమాణాల విధానం · భారతదేశం మాత్రమే", adminTempWhatsapp:"A strong temporary password will be generated automatically and shared through WhatsApp after account creation.", adminStaffOnly:"Only Staff and Participant account requests. No approval, configuration, or answer-key permissions.", adminReplaceNote:"Replaces the existing Karthika login with a fresh Admin · Account Creator account. The new password is generated securely and prepared for her WhatsApp number.", adminOpenWhatsapp:"Open WhatsApp credential message →", adminSuperOnly:"Only Super Admin can view the complete account directory.", adminRefreshAccounts:"Tap “View / Refresh all user accounts” to load the account list.", adminWhatsappOnce:"WhatsApp opens with the username and new temporary password. Review and tap Send. This password is shown only once.", adminCreatedDate:"Created:", adminDateUnavailable:"Date unavailable", adminGuardianEmail:"Guardian contact email (for consent matching)", adminStudent:"Student", adminGuardian:"Guardian", adminCompetitionAdmin:"Competition Admin", adminReviewer:"Reviewer", adminSupport:"Support", adminUsernameRule:"Username is derived from the full name. A secure temporary password is generated on the server.", adminNameLabel:"Name:", adminUsernameLabel:"Username:", adminPasswordLabel:"Temporary password:", adminSendWhatsapp:"Send via WhatsApp →", adminReviewSend:"WhatsApp opens with the complete message. Review it and tap Send. Credentials are shown once; save or send them before leaving this page.", adminExistingCompetition:"Existing competition ID (leave blank to create)", adminCompetitionUuid:"UUID for an existing competition", adminDraftAgeBand:"The example age band is a draft placeholder only. Replace it with competition-owner-approved age boundaries before saving. Saving creates a draft; it does not open registration.", adminSavingSecure:"Saving securely…", adminSelectAnswer:"Select one answer", adminYourAnswer:"Your answer", examIncomplete:"పరీక్ష సేవ నుండి అసంపూర్ణ సెషన్ వచ్చింది.", examRestored:"పరీక్ష సెషన్ పునరుద్ధరించబడింది. అధికారిక గడువును పోటీ సర్వర్ నిర్ణయిస్తుంది.", examStartFailed:"పరీక్షను ప్రారంభించలేకపోయాము.", examOfflineRead:"ఆఫ్‌లైన్‌లో సేవ్ చేసిన సమాధానాలను చదవలేకపోయాము. ఈ ట్యాబ్‌ను తెరిచి ఉంచి, కొనసాగించే ముందు సపోర్ట్‌ను సంప్రదించండి.", examSavedLocal:"పరికర నిల్వ నిండిపోయింది. రిఫ్రెష్ చేస్తే తాజా సమాధానం నిలవకపోవచ్చు.", examSavedServer:"ప్రస్తుత సమాధానాలన్నీ పోటీ సర్వర్‌లో సేవ్ అయ్యాయి.", examAutosaveFailed:"ఆటోసేవ్ విఫలమైంది; మీ పరికరంలోని సమాధానాలు అలాగే ఉన్నాయి.", examTimeUpSending:"సమయం ముగిసింది. సేవ్ చేసిన సమాధానాలు పోటీ సర్వర్‌కు పంపుతున్నాం…", examExpiredModeration:"సమయం ముగిసింది. మీ ప్రయత్నం సమీక్ష కోసం పోటీ సర్వర్‌కు సమర్పించబడింది.", examAutoSubmitFailed:"ఆటోమేటిక్ సమర్పణను నిర్ధారించలేకపోయాము. మళ్లీ కనెక్ట్ అయి పోటీ సపోర్ట్‌ను సంప్రదించండి.", examConfirmSubmit:"మీ సమాధానాలను ఇప్పుడే సమర్పించాలా? సమర్పించిన తర్వాత మార్చలేరు.", examReceivedModeration:"మీ సమర్పణ అందింది. అధికారిక సమీక్ష పూర్తయ్యే వరకు ఫలితాలు నిలిపివేయబడతాయి.", examSubmitFailed:"సమర్పణ విఫలమైంది. మళ్లీ ప్రయత్నించేందుకు మీ సమాధానాలు సేవ్ చేయబడ్డాయి.", examAuthNotConfigured:"ఈ డిప్లాయ్‌మెంట్‌లో పోటీ ప్రత్యేక ధృవీకరణ కనెక్షన్ సెటప్ కాలేదు.", examParticipant:"పాల్గొనేవారు", examEligibility:"అర్హత:", examRegistration:"నమోదు:", examStarts:"ప్రారంభం:", examScheduleTBA:"షెడ్యూల్ త్వరలో ప్రకటించబడుతుంది", examServerListNote:"ఈ జాబితా మీ సైన్-ఇన్ ఖాతా కోసం మాత్రమే సర్వర్ రూపొందిస్తుంది. పరీక్ష ప్రారంభంలో అర్హత, సమయ నియమాలు మళ్లీ తనిఖీ అవుతాయి.", examDeadline:"సర్వర్ గడువు:", examAttempt:"ప్రయత్నం:", examDeadlinePassed:"చూపిన గడువు ముగిసింది. సవరణ, సమర్పణ నిలిపివేయబడ్డాయి; సర్వర్ ప్రయత్నాన్ని ముగించేందుకు మళ్లీ కనెక్ట్ అవ్వండి.", examLocalPending:"నెట్‌వర్క్ అంతరాయం సమయంలో పెండింగ్ సమాధానాలు ఈ పరికరంలో ఉంటాయి. సేవ్ అయినట్లుగా పరిగణించేందుకు సర్వర్ నిర్ధారణ అవసరం.", homeEyebrow:"VATTAMS · సోరోబన్ ఛాలెంజ్", homeJourney:"మీ ఛాంపియన్‌షిప్ ప్రయాణం", homeTitle:"ఆత్మవిశ్వాసంతో పోటీపడండి.", homeStatus:"పోటీ నమోదు సెటప్ అవసరం", homeRegister:"నమోదు", homeRegisterText:"అవసరమైన చోట విద్యార్థి, తల్లిదండ్రుల వివరాలతో పోటీ ప్రొఫైల్ సృష్టించండి.", homeVerify:"ధృవీకరణ", homeVerifyText:"వయస్సు అర్హత, నమోదు స్థితిని మా బృందం తనిఖీ చేస్తుంది.", homeChallenge:"ఛాలెంజ్‌లో పాల్గొనండి", homeChallengeText:"కేటాయించిన సమయంలో పరీక్ష రాయండి. మీ పురోగతి సురక్షితంగా సేవ్ చేసి తిరిగి పొందవచ్చు.", homeResults:"ఫలితాలను చూడండి", homeResultsText:"ఫలితాలు, సర్టిఫికెట్లు ప్రకటించే ముందు స్కోర్లు తనిఖీ చేసి ఆమోదిస్తారు.", homeIntegrity:"పోటీ సమగ్రతకే ప్రాధాన్యం", homeIntegrityText:"అధికారిక ప్రశ్నపత్రాలు, సమాధాన కీలు ఇక్కడ చూపించబడవు. భద్రత, కంటెంట్ సమీక్ష పూర్తయ్యాకే పరీక్ష, స్కోరింగ్, నమోదు సేవలు ప్రారంభమవుతాయి.", homeRegistrationInfo:"నమోదు సమాచారం", homeProofSoroban:"ప్రామాణిక సోరోబన్", homeProofOnline:"షెడ్యూల్ ఛాలెంజ్", homeProofSecure:"ధృవీకరించిన ఫలితాలు", homeMethod:"జపనీస్ పద్ధతి", homePortal:"పోటీ పోర్టల్", homeUpper:"పై పూస · విలువ 5", homeLower:"కింది పూసలు · ఒక్కొక్కటి 1", homeCount:"లెక్కించండి", homeCalculate:"గణించండి", homeExcel:"రాణించండి", languageLabel:"భాష", homeAria:"VATTAMS అబాకస్ హోమ్", homeFooter:"స్వతంత్ర ఆన్‌లైన్ పోటీ వేదిక", competitionTitle:"వయస్సు వారీ పోటీ షెడ్యూల్", competitionNotice:"భారతదేశంలో ఉన్నవారికి మాత్రమే · నమోదు 29 డిసెంబర్ 2026 రాత్రి 12:00 ISTకు ప్రారంభం", competitionIntro:"అంతర్జాతీయ ప్రమాణాలతో పోటీ విధానం. భారతదేశంలో ఉన్నవారు మాత్రమే పాల్గొనవచ్చు. భారతీయ మొబైల్ (+91), INR చెల్లింపు, IST సమయాలు వర్తిస్తాయి.", competitionFee:"ముందస్తు చెల్లింపు 29 డిసెంబర్ రాత్రి 12:00 ISTకు ప్రారంభమవుతుంది. మొత్తం ₹1,198 · ముందస్తు ₹399 · హాల్ టికెట్‌కు ముందు మిగిలిన ₹799.", competitionDates:"చివరి తేదీ: 9 జనవరి 2027, రాత్రి 11:59 IST · వయస్సు లెక్కింపు తేదీ: 26 జనవరి 2027 · పోటీ: 14 ఫిబ్రవరి 2027.", batchTimes:"బ్యాచ్ సమయాలు · 14 ఫిబ్రవరి 2027 (IST)", ageQuestions:"ప్రతి వయస్సు విభాగానికి 30 ప్రశ్నలు. సమయాలు R2 పైలట్ రికార్డు ప్రకారం ఉంటాయి.", batchLabel:"బ్యాచ్", questionsLabel:"ప్రశ్నలు", upToAge8:"8 ఏళ్ల వరకు", agesLabel:"వయస్సు", minutesShort:"ని", secondsShort:"సె", approvedOnly:"ఆమోదించిన నమోదులకు మాత్రమే పరీక్ష అవకాశం ఉంటుంది.", serverTiming:"ప్రారంభ సమయం మరియు గడువును సర్వర్ నిర్ణయిస్తుంది.", noKeys:"జవాబు కీలు లేదా స్కోరింగ్ సమాచారం లేకుండా ప్రశ్నలు అందించబడతాయి.", recoverAnswers:"నెట్‌వర్క్ అంతరాయం తర్వాత సమాధానాలను తిరిగి పొందవచ్చు.", finalSubmit:"చివరి సమర్పణ సర్వర్‌లో లాక్ చేసి స్కోర్ చేయబడుతుంది.", resultsModerated:"పరిశీలన మరియు ఆమోదం తర్వాతే ఫలితాలు ప్రకటించబడతాయి.", noExam:"ప్రస్తుతం ప్రత్యక్ష పరీక్ష అందుబాటులో లేదు · సమయాలు పైలట్ ఆధారితం", helpEyebrow:"న్యాయమైన పోటీ & సహాయం", helpTitle:"నియమాలు మరియు పాల్గొనేవారి సహాయం", helpIntro:"ఇది అంతర్జాతీయ ప్రమాణాల పోటీ విధానం; ప్రస్తుతం భారతదేశంలో ఉన్నవారికే నిర్వహించబడుతుంది. నమోదు సహాయానికి భారతీయ 10 అంకెల మొబైల్ (+91) అవసరం. ఫీజులు INRలో, భారతీయ UPI ద్వారా; సమయాలు IST ప్రకారం ఉంటాయి.", helpRules:"పోటీ తేదీలు, ఫీజులు, వయస్సు విభాగాలు, అనుమతించిన పరికరాలు, సౌలభ్య ఏర్పాట్లు మరియు ప్రయత్న నియమాలు అధికారిక నియమాలలో ప్రకటించబడతాయి.", helpPrivacy:"పోటీ సహాయం పేరుతో ఎవరైనా అడిగినా పాస్‌వర్డ్‌లు, OTPలు లేదా వ్యక్తిగత సమాధానాలను పంచుకోవద్దు.", accountEyebrow:"పాల్గొనేవారి ప్రవేశం", accountTitle:"యూజర్ పేరు మరియు పాస్‌వర్డ్‌తో సైన్ ఇన్", accountConnection:"Supabase కనెక్షన్ అవసరం", accountSigned:"మీరు సైన్ ఇన్ అయ్యారు. నమోదు అర్హత మరియు పరీక్ష ప్రవేశానికి నిర్వాహక అనుమతి అవసరం.", signOut:"సైన్ అవుట్", username:"యూజర్ పేరు", password:"పాస్‌వర్డ్", usernamePlaceholder:"మీ యూజర్ పేరు", passwordPlaceholder:"నిర్వాహకుడు ఇచ్చిన పాస్‌వర్డ్", signIn:"సైన్ ఇన్", signingIn:"సైన్ ఇన్ అవుతోంది…", accountPolicy:"ఖాతాలను పోటీ నిర్వాహకుడు మాత్రమే సృష్టించి అందిస్తారు. పబ్లిక్ సైన్-అప్ నిలిపివేయబడింది.", signedInOk:"విజయవంతంగా సైన్ ఇన్ అయ్యారు.", signedOut:"సైన్ అవుట్ అయ్యారు.", signOutFailed:"సైన్ అవుట్ కాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.", invalidLogin:"యూజర్ పేరు లేదా పాస్‌వర్డ్ తప్పు, లేదా ఖాతా క్రియాశీలంగా లేదు.", examEyebrow:"ప్రత్యక్ష పోటీ · పాల్గొనేవారి పరీక్ష గది", examTitle:"అధికారిక సోరోబన్ ఛాలెంజ్", examAuth:"ఈ విడుదలలో పోటీ అథెంటికేషన్ కనెక్షన్ కాన్ఫిగర్ చేయబడలేదు.", examSignIn:"పరీక్ష గదిలోకి వెళ్లే ముందు ధృవీకరించిన పాల్గొనేవారి ఖాతాతో సైన్ ఇన్ చేయండి.", examGoSignIn:"సురక్షిత సైన్ ఇన్‌కు వెళ్లండి", examList:"మీ నమోదు చేసిన పోటీలు", examLoading:"మీ సురక్షిత పోటీ జాబితా లోడ్ అవుతోంది…", examEmpty:"ఈ ఖాతాకు ధృవీకరించిన పోటీ నమోదు ఇంకా లింక్ కాలేదు. పరీక్ష కనిపించడానికి ముందు అర్హత ఆమోదం అవసరం.", examStart:"పరీక్ష ప్రారంభించు / కొనసాగించు", examClosed:"పరీక్ష ఇంకా ప్రారంభం కాలేదు", examSave:"ఇప్పుడే సేవ్ చేయండి", examSubmit:"చివరి సమాధానాలను సమర్పించండి", examSubmitting:"సమర్పిస్తోంది…", examSubmitted:"సమర్పించబడింది", examOffline:"ఆఫ్‌లైన్ · సమాధానాలు క్యూలో ఉన్నాయి", examConnected:"కనెక్ట్ అయింది"
};
extraTranslations.kn = { ...extraTranslations.en,
 competitionEyebrow:"R2 ಚಾಂಪಿಯನ್‌ಶಿಪ್ ವಿಧಾನ", homeHeroKicker:"ಅಂತರರಾಷ್ಟ್ರೀಯ ಮಾನದಂಡದ ವಿಧಾನ · ಭಾರತ ಮಾತ್ರ", adminTempWhatsapp:"A strong temporary password will be generated automatically and shared through WhatsApp after account creation.", adminStaffOnly:"Only Staff and Participant account requests. No approval, configuration, or answer-key permissions.", adminReplaceNote:"Replaces the existing Karthika login with a fresh Admin · Account Creator account. The new password is generated securely and prepared for her WhatsApp number.", adminOpenWhatsapp:"Open WhatsApp credential message →", adminSuperOnly:"Only Super Admin can view the complete account directory.", adminRefreshAccounts:"Tap “View / Refresh all user accounts” to load the account list.", adminWhatsappOnce:"WhatsApp opens with the username and new temporary password. Review and tap Send. This password is shown only once.", adminCreatedDate:"Created:", adminDateUnavailable:"Date unavailable", adminGuardianEmail:"Guardian contact email (for consent matching)", adminStudent:"Student", adminGuardian:"Guardian", adminCompetitionAdmin:"Competition Admin", adminReviewer:"Reviewer", adminSupport:"Support", adminUsernameRule:"Username is derived from the full name. A secure temporary password is generated on the server.", adminNameLabel:"Name:", adminUsernameLabel:"Username:", adminPasswordLabel:"Temporary password:", adminSendWhatsapp:"Send via WhatsApp →", adminReviewSend:"WhatsApp opens with the complete message. Review it and tap Send. Credentials are shown once; save or send them before leaving this page.", adminExistingCompetition:"Existing competition ID (leave blank to create)", adminCompetitionUuid:"UUID for an existing competition", adminDraftAgeBand:"The example age band is a draft placeholder only. Replace it with competition-owner-approved age boundaries before saving. Saving creates a draft; it does not open registration.", adminSavingSecure:"Saving securely…", adminSelectAnswer:"Select one answer", adminYourAnswer:"Your answer", examIncomplete:"ಪರೀಕ್ಷಾ ಸೇವೆಯಿಂದ ಅಪೂರ್ಣ ಸೆಷನ್ ಬಂದಿದೆ.", examRestored:"ಪರೀಕ್ಷಾ ಸೆಷನ್ ಮರುಸ್ಥಾಪಿಸಲಾಗಿದೆ. ಅಧಿಕೃತ ಗಡುವನ್ನು ಸ್ಪರ್ಧಾ ಸರ್ವರ್ ನಿರ್ಧರಿಸುತ್ತದೆ.", examStartFailed:"ಪರೀಕ್ಷೆಯನ್ನು ಪ್ರಾರಂಭಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.", examOfflineRead:"ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಉಳಿಸಿದ ಉತ್ತರಗಳನ್ನು ಓದಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಈ ಟ್ಯಾಬ್ ತೆರೆದಿಡಿ ಮತ್ತು ಮುಂದುವರಿಯುವ ಮೊದಲು ಬೆಂಬಲವನ್ನು ಸಂಪರ್ಕಿಸಿ.", examSavedLocal:"ಸಾಧನದ ಸಂಗ್ರಹಣೆ ತುಂಬಿದೆ. ರಿಫ್ರೆಶ್ ಮಾಡಿದರೆ ಇತ್ತೀಚಿನ ಉತ್ತರ ಉಳಿಯದೇ ಇರಬಹುದು.", examSavedServer:"ಪ್ರಸ್ತುತ ಎಲ್ಲಾ ಉತ್ತರಗಳು ಸ್ಪರ್ಧಾ ಸರ್ವರ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ.", examAutosaveFailed:"ಸ್ವಯಂ ಉಳಿಸುವಿಕೆ ವಿಫಲವಾಗಿದೆ; ಸಾಧನದಲ್ಲಿನ ಉತ್ತರಗಳು ಉಳಿದಿವೆ.", examTimeUpSending:"ಸಮಯ ಮುಗಿದಿದೆ. ಉಳಿಸಿದ ಉತ್ತರಗಳನ್ನು ಸ್ಪರ್ಧಾ ಸರ್ವರ್‌ಗೆ ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ…", examExpiredModeration:"ಸಮಯ ಮುಗಿದಿದೆ. ನಿಮ್ಮ ಪ್ರಯತ್ನವನ್ನು ಪರಿಶೀಲನೆಗಾಗಿ ಸ್ಪರ್ಧಾ ಸರ್ವರ್‌ಗೆ ಸಲ್ಲಿಸಲಾಗಿದೆ.", examAutoSubmitFailed:"ಸ್ವಯಂಚಾಲಿತ ಸಲ್ಲಿಕೆಯನ್ನು ದೃಢೀಕರಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಸಂಪರ್ಕಿಸಿ ಸ್ಪರ್ಧಾ ಬೆಂಬಲವನ್ನು ಸಂಪರ್ಕಿಸಿ.", examConfirmSubmit:"ನಿಮ್ಮ ಉತ್ತರಗಳನ್ನು ಈಗ ಸಲ್ಲಿಸಬೇಕೆ? ಸಲ್ಲಿಸಿದ ನಂತರ ಬದಲಾಯಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ.", examReceivedModeration:"ನಿಮ್ಮ ಸಲ್ಲಿಕೆ ಸ್ವೀಕರಿಸಲಾಗಿದೆ. ಅಧಿಕೃತ ಪರಿಶೀಲನೆ ಆಗುವವರೆಗೆ ಫಲಿತಾಂಶಗಳನ್ನು ತಡೆಹಿಡಿಯಲಾಗುತ್ತದೆ.", examSubmitFailed:"ಸಲ್ಲಿಕೆ ವಿಫಲವಾಗಿದೆ. ಮರುಪ್ರಯತ್ನಕ್ಕೆ ನಿಮ್ಮ ಉಳಿಸಿದ ಉತ್ತರಗಳು ಲಭ್ಯವಿವೆ.", examAuthNotConfigured:"ಈ ಡಿಪ್ಲಾಯ್‌ಮೆಂಟ್‌ನಲ್ಲಿ ಸ್ಪರ್ಧೆಯ ವಿಶೇಷ ದೃಢೀಕರಣ ಸಂಪರ್ಕವನ್ನು ಹೊಂದಿಸಲಾಗಿಲ್ಲ.", examParticipant:"ಭಾಗವಹಿಸುವವರು", examEligibility:"ಅರ್ಹತೆ:", examRegistration:"ನೋಂದಣಿ:", examStarts:"ಪ್ರಾರಂಭ:", examScheduleTBA:"ವೇಳಾಪಟ್ಟಿ ಪ್ರಕಟಿಸಲಾಗುವುದು", examServerListNote:"ಈ ಪಟ್ಟಿಯನ್ನು ಸೈನ್-ಇನ್ ಖಾತೆಗೆ ಮಾತ್ರ ಸರ್ವರ್ ರಚಿಸುತ್ತದೆ. ಪರೀಕ್ಷೆ ಆರಂಭಿಸುವಾಗ ಅರ್ಹತೆ ಮತ್ತು ಸಮಯ ನಿಯಮಗಳನ್ನು ಮತ್ತೆ ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ.", examDeadline:"ಸರ್ವರ್ ಗಡುವು:", examAttempt:"ಪ್ರಯತ್ನ:", examDeadlinePassed:"ತೋರಿಸಿರುವ ಗಡುವು ಮುಗಿದಿದೆ. ತಿದ್ದುಪಡಿ ಮತ್ತು ಸಲ್ಲಿಕೆ ನಿಷ್ಕ್ರಿಯವಾಗಿವೆ; ಸರ್ವರ್ ಪ್ರಯತ್ನವನ್ನು ಅಂತಿಮಗೊಳಿಸಲು ಮತ್ತೆ ಸಂಪರ್ಕಿಸಿ.", examLocalPending:"ನೆಟ್‌ವರ್ಕ್ ಅಡಚಣೆಯ ಸಮಯದಲ್ಲಿ ಬಾಕಿ ಉತ್ತರಗಳು ಈ ಸಾಧನದಲ್ಲಿರುತ್ತವೆ. ಉಳಿಸಲಾಗಿದೆ ಎಂದು ಪರಿಗಣಿಸಲು ಸರ್ವರ್ ದೃಢೀಕರಣ ಅಗತ್ಯ.", homeEyebrow:"VATTAMS · ಸೊರೊಬನ್ ಸವಾಲು", homeJourney:"ನಿಮ್ಮ ಚಾಂಪಿಯನ್‌ಶಿಪ್ ಪಯಣ", homeTitle:"ಆತ್ಮವಿಶ್ವಾಸದಿಂದ ಸ್ಪರ್ಧಿಸಿ.", homeStatus:"ಸ್ಪರ್ಧಾ ನೋಂದಣಿ ಸೆಟಪ್ ಅಗತ್ಯ", homeRegister:"ನೋಂದಣಿ", homeRegisterText:"ಅಗತ್ಯವಿದ್ದಲ್ಲಿ ವಿದ್ಯಾರ್ಥಿ ಮತ್ತು ಪೋಷಕರ ವಿವರಗಳೊಂದಿಗೆ ಸ್ಪರ್ಧಾ ಪ್ರೊಫೈಲ್ ರಚಿಸಿ.", homeVerify:"ಪರಿಶೀಲನೆ", homeVerifyText:"ವಯಸ್ಸಿನ ಅರ್ಹತೆ ಮತ್ತು ನೋಂದಣಿ ಸ್ಥಿತಿಯನ್ನು ನಮ್ಮ ತಂಡ ಪರಿಶೀಲಿಸುತ್ತದೆ.", homeChallenge:"ಸವಾಲಿನಲ್ಲಿ ಭಾಗವಹಿಸಿ", homeChallengeText:"ನಿಗದಿತ ಸಮಯದಲ್ಲಿ ಪ್ರಯತ್ನಿಸಿ. ನಿಮ್ಮ ಪ್ರಗತಿಯನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸಿ ಮರುಪಡೆಯಬಹುದು.", homeResults:"ಫಲಿತಾಂಶಗಳನ್ನು ನೋಡಿ", homeResultsText:"ಫಲಿತಾಂಶ ಮತ್ತು ಪ್ರಮಾಣಪತ್ರ ಪ್ರಕಟಿಸುವ ಮೊದಲು ಅಂಕಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಅನುಮೋದಿಸಲಾಗುತ್ತದೆ.", homeIntegrity:"ಸ್ಪರ್ಧೆಯ ಪ್ರಾಮಾಣಿಕತೆ ಮುಖ್ಯ", homeIntegrityText:"ಅಧಿಕೃತ ಪ್ರಶ್ನೆಪತ್ರಿಕೆ ಮತ್ತು ಉತ್ತರ ಕೀಗಳನ್ನು ಇಲ್ಲಿ ತೋರಿಸಲಾಗುವುದಿಲ್ಲ. ಭದ್ರತೆ ಮತ್ತು ವಿಷಯ ಪರಿಶೀಲನೆ ನಂತರವೇ ಪರೀಕ್ಷೆ, ಅಂಕಮೌಲ್ಯಮಾಪನ, ನೋಂದಣಿ ಸೇವೆಗಳು ಸಕ್ರಿಯವಾಗುತ್ತವೆ.", homeRegistrationInfo:"ನೋಂದಣಿ ಮಾಹಿತಿ", homeProofSoroban:"ಅಧಿಕೃತ ಸೊರೊಬನ್", homeProofOnline:"ನಿಗದಿತ ಸವಾಲು", homeProofSecure:"ಪರಿಶೀಲಿತ ಫಲಿತಾಂಶಗಳು", homeMethod:"ಜಪಾನೀಸ್ ವಿಧಾನ", homePortal:"ಸ್ಪರ್ಧಾ ಪೋರ್ಟಲ್", homeUpper:"ಮೇಲಿನ ಮಣಿ · ಮೌಲ್ಯ 5", homeLower:"ಕೆಳಗಿನ ಮಣಿಗಳು · ತಲಾ 1", homeCount:"ಎಣಿಸಿ", homeCalculate:"ಲೆಕ್ಕಿಸಿ", homeExcel:"ಉತ್ಕೃಷ್ಟರಾಗಿ", languageLabel:"ಭಾಷೆ", homeAria:"VATTAMS ಅಬಾಕಸ್ ಮುಖಪುಟ", homeFooter:"ಸ್ವತಂತ್ರ ಆನ್‌ಲೈನ್ ಸ್ಪರ್ಧಾ ವೇದಿಕೆ", competitionTitle:"ವಯಸ್ಸಿನ ಪ್ರಕಾರ ಸ್ಪರ್ಧೆಯ ವೇಳಾಪಟ್ಟಿ", competitionNotice:"ಭಾರತದಲ್ಲಿರುವವರಿಗೆ ಮಾತ್ರ · ನೋಂದಣಿ 29 ಡಿಸೆಂಬರ್ 2026 ರಾತ್ರಿ 12:00 ISTಕ್ಕೆ ಆರಂಭ", competitionIntro:"ಅಂತರರಾಷ್ಟ್ರೀಯ ಮಾನದಂಡದ ಸ್ಪರ್ಧಾ ವಿಧಾನ. ಭಾರತದಲ್ಲಿರುವವರು ಮಾತ್ರ ಭಾಗವಹಿಸಬಹುದು. ಭಾರತೀಯ ಮೊಬೈಲ್ (+91), INR ಪಾವತಿ ಮತ್ತು IST ಸಮಯ ಅನ್ವಯಿಸುತ್ತವೆ.", competitionFee:"ಮುಂಗಡ ಪಾವತಿ 29 ಡಿಸೆಂಬರ್ ರಾತ್ರಿ 12:00 ISTಕ್ಕೆ ಆರಂಭ. ಒಟ್ಟು ₹1,198 · ಮುಂಗಡ ₹399 · ಹಾಲ್ ಟಿಕೆಟ್ ಮೊದಲು ಬಾಕಿ ₹799.", competitionDates:"ಕೊನೆಯ ದಿನ: 9 ಜನವರಿ 2027, ರಾತ್ರಿ 11:59 IST · ವಯಸ್ಸು ಲೆಕ್ಕಿಸುವ ದಿನಾಂಕ: 26 ಜನವರಿ 2027 · ಸ್ಪರ್ಧೆ: 14 ಫೆಬ್ರವರಿ 2027.", batchTimes:"ಬ್ಯಾಚ್ ಸಮಯಗಳು · 14 ಫೆಬ್ರವರಿ 2027 (IST)", ageQuestions:"ಪ್ರತಿ ವಯಸ್ಸಿನ ವಿಭಾಗಕ್ಕೆ 30 ಪ್ರಶ್ನೆಗಳು. ಸಮಯಗಳು R2 ಪೈಲಟ್ ದಾಖಲೆಯ ಪ್ರಕಾರ.", batchLabel:"ಬ್ಯಾಚ್", questionsLabel:"ಪ್ರಶ್ನೆಗಳು", upToAge8:"8 ವರ್ಷಗಳವರೆಗೆ", agesLabel:"ವಯಸ್ಸು", minutesShort:"ನಿಮಿ", secondsShort:"ಸೆ", approvedOnly:"ಅನುಮೋದಿತ ನೋಂದಣಿಗಳಿಗೆ ಮಾತ್ರ ಪರೀಕ್ಷಾ ಅವಕಾಶ.", serverTiming:"ಆರಂಭದ ಸಮಯ ಮತ್ತು ಗಡುವನ್ನು ಸರ್ವರ್ ನಿರ್ಧರಿಸುತ್ತದೆ.", noKeys:"ಉತ್ತರ ಕೀ ಅಥವಾ ಅಂಕಗಳ ಮಾಹಿತಿಯಿಲ್ಲದೆ ಪ್ರಶ್ನೆಗಳನ್ನು ನೀಡಲಾಗುತ್ತದೆ.", recoverAnswers:"ನೆಟ್‌ವರ್ಕ್ ಅಡಚಣೆಯ ನಂತರ ಉತ್ತರಗಳನ್ನು ಮರುಪಡೆಯಬಹುದು.", finalSubmit:"ಅಂತಿಮ ಸಲ್ಲಿಕೆಯನ್ನು ಸರ್ವರ್‌ನಲ್ಲಿ ಲಾಕ್ ಮಾಡಿ ಮೌಲ್ಯಮಾಪನ ಮಾಡಲಾಗುತ್ತದೆ.", resultsModerated:"ಪರಿಶೀಲನೆ ಮತ್ತು ಅನುಮೋದನೆಯ ನಂತರ ಮಾತ್ರ ಫಲಿತಾಂಶ ಪ್ರಕಟಿಸಲಾಗುತ್ತದೆ.", noExam:"ಇನ್ನೂ ಯಾವುದೇ ಲೈವ್ ಪರೀಕ್ಷೆ ತೆರೆಯಲಾಗಿಲ್ಲ · ಸಮಯಗಳು ಪೈಲಟ್ ಆಧಾರಿತ", helpEyebrow:"ನ್ಯಾಯಯುತ ಸ್ಪರ್ಧೆ ಮತ್ತು ಸಹಾಯ", helpTitle:"ನಿಯಮಗಳು ಮತ್ತು ಭಾಗವಹಿಸುವವರ ಸಹಾಯ", helpIntro:"ಇದು ಅಂತರರಾಷ್ಟ್ರೀಯ ಮಾನದಂಡದ ಸ್ಪರ್ಧಾ ವಿಧಾನ; ಪ್ರಸ್ತುತ ಭಾರತದಲ್ಲಿರುವವರಿಗೆ ಮಾತ್ರ. ನೋಂದಣಿ ಸಹಾಯಕ್ಕೆ ಭಾರತೀಯ 10 ಅಂಕಿಯ ಮೊಬೈಲ್ (+91) ಅಗತ್ಯ. ಶುಲ್ಕ INRನಲ್ಲಿ, ಭಾರತೀಯ UPI ಮೂಲಕ; ಸಮಯ IST ಪ್ರಕಾರ.", helpRules:"ಸ್ಪರ್ಧೆಯ ದಿನಾಂಕ, ಶುಲ್ಕ, ವಯಸ್ಸಿನ ಗುಂಪುಗಳು, ಅನುಮತಿಸಲಾದ ಸಾಧನಗಳು, ಪ್ರವೇಶ ಸೌಲಭ್ಯಗಳು ಮತ್ತು ಪ್ರಯತ್ನದ ನಿಯಮಗಳನ್ನು ಅಧಿಕೃತ ನಿಯಮಗಳಲ್ಲಿ ಪ್ರಕಟಿಸಲಾಗುತ್ತದೆ.", helpPrivacy:"ಸ್ಪರ್ಧಾ ಸಹಾಯ ಎಂದು ಹೇಳುವ ಯಾರೊಂದಿಗೂ ಪಾಸ್‌ವರ್ಡ್, OTP ಅಥವಾ ಖಾಸಗಿ ಉತ್ತರಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.", accountEyebrow:"ಭಾಗವಹಿಸುವವರ ಪ್ರವೇಶ", accountTitle:"ಬಳಕೆದಾರ ಹೆಸರು ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಲಾಗಿನ್", accountConnection:"Supabase ಸಂಪರ್ಕ ಅಗತ್ಯ", accountSigned:"ನೀವು ಲಾಗಿನ್ ಆಗಿದ್ದೀರಿ. ನೋಂದಣಿ ಅರ್ಹತೆ ಮತ್ತು ಪರೀಕ್ಷಾ ಪ್ರವೇಶಕ್ಕೆ ನಿರ್ವಾಹಕರ ಅನುಮತಿ ಅಗತ್ಯ.", signOut:"ಲಾಗ್ ಔಟ್", username:"ಬಳಕೆದಾರ ಹೆಸರು", password:"ಪಾಸ್‌ವರ್ಡ್", usernamePlaceholder:"ನಿಮ್ಮ ಬಳಕೆದಾರ ಹೆಸರು", passwordPlaceholder:"ನಿರ್ವಾಹಕರು ನೀಡಿದ ಪಾಸ್‌ವರ್ಡ್", signIn:"ಲಾಗಿನ್", signingIn:"ಲಾಗಿನ್ ಆಗುತ್ತಿದೆ…", accountPolicy:"ಖಾತೆಗಳನ್ನು ಸ್ಪರ್ಧೆಯ ನಿರ್ವಾಹಕರು ಮಾತ್ರ ರಚಿಸಿ ನೀಡುತ್ತಾರೆ. ಸಾರ್ವಜನಿಕ ಸೈನ್-ಅಪ್ ನಿಷ್ಕ್ರಿಯವಾಗಿದೆ.", signedInOk:"ಯಶಸ್ವಿಯಾಗಿ ಲಾಗಿನ್ ಆಗಿದೆ.", signedOut:"ಲಾಗ್ ಔಟ್ ಆಗಿದೆ.", signOutFailed:"ಲಾಗ್ ಔಟ್ ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.", invalidLogin:"ಬಳಕೆದಾರ ಹೆಸರು ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ತಪ್ಪಾಗಿದೆ ಅಥವಾ ಖಾತೆ ಸಕ್ರಿಯವಾಗಿಲ್ಲ.", examEyebrow:"ಲೈವ್ ಸ್ಪರ್ಧೆ · ಭಾಗವಹಿಸುವವರ ಪರೀಕ್ಷಾ ಕೊಠಡಿ", examTitle:"ಅಧಿಕೃತ ಸೊರೊಬನ್ ಸವಾಲು", examAuth:"ಈ ಪ್ರಕಟಣೆಯಲ್ಲಿ ಸ್ಪರ್ಧೆಯ ದೃಢೀಕರಣ ಸಂಪರ್ಕವನ್ನು ಹೊಂದಿಸಲಾಗಿಲ್ಲ.", examSignIn:"ಪರೀಕ್ಷಾ ಕೊಠಡಿಗೆ ಪ್ರವೇಶಿಸುವ ಮೊದಲು ಪರಿಶೀಲಿತ ಖಾತೆಯಿಂದ ಲಾಗಿನ್ ಆಗಿ.", examGoSignIn:"ಸುರಕ್ಷಿತ ಲಾಗಿನ್‌ಗೆ ಹೋಗಿ", examList:"ನಿಮ್ಮ ನೋಂದಾಯಿತ ಸ್ಪರ್ಧೆಗಳು", examLoading:"ನಿಮ್ಮ ಸುರಕ್ಷಿತ ಸ್ಪರ್ಧಾ ಪಟ್ಟಿ ಲೋಡ್ ಆಗುತ್ತಿದೆ…", examEmpty:"ಈ ಖಾತೆಗೆ ದೃಢೀಕೃತ ಸ್ಪರ್ಧಾ ನೋಂದಣಿ ಲಿಂಕ್ ಆಗಿಲ್ಲ. ಪರೀಕ್ಷೆ ಕಾಣಲು ಅರ್ಹತೆ ಅನುಮೋದನೆ ಅಗತ್ಯ.", examStart:"ಪರೀಕ್ಷೆ ಪ್ರಾರಂಭಿಸಿ / ಮುಂದುವರಿಸಿ", examClosed:"ಪರೀಕ್ಷೆ ಇನ್ನೂ ತೆರೆಯಲಾಗಿಲ್ಲ", examSave:"ಈಗ ಉಳಿಸಿ", examSubmit:"ಅಂತಿಮ ಉತ್ತರಗಳನ್ನು ಸಲ್ಲಿಸಿ", examSubmitting:"ಸಲ್ಲಿಸಲಾಗುತ್ತಿದೆ…", examSubmitted:"ಸಲ್ಲಿಸಲಾಗಿದೆ", examOffline:"ಆಫ್‌ಲೈನ್ · ಉತ್ತರಗಳು ಸರದಿಯಲ್ಲಿವೆ", examConnected:"ಸಂಪರ್ಕಿಸಲಾಗಿದೆ"
};
extraTranslations.ml = { ...extraTranslations.en,
 competitionEyebrow:"R2 ചാമ്പ്യൻഷിപ്പ് രീതി", homeHeroKicker:"അന്താരാഷ്ട്ര നിലവാരത്തിലുള്ള രീതി · ഇന്ത്യ മാത്രം", adminTempWhatsapp:"A strong temporary password will be generated automatically and shared through WhatsApp after account creation.", adminStaffOnly:"Only Staff and Participant account requests. No approval, configuration, or answer-key permissions.", adminReplaceNote:"Replaces the existing Karthika login with a fresh Admin · Account Creator account. The new password is generated securely and prepared for her WhatsApp number.", adminOpenWhatsapp:"Open WhatsApp credential message →", adminSuperOnly:"Only Super Admin can view the complete account directory.", adminRefreshAccounts:"Tap “View / Refresh all user accounts” to load the account list.", adminWhatsappOnce:"WhatsApp opens with the username and new temporary password. Review and tap Send. This password is shown only once.", adminCreatedDate:"Created:", adminDateUnavailable:"Date unavailable", adminGuardianEmail:"Guardian contact email (for consent matching)", adminStudent:"Student", adminGuardian:"Guardian", adminCompetitionAdmin:"Competition Admin", adminReviewer:"Reviewer", adminSupport:"Support", adminUsernameRule:"Username is derived from the full name. A secure temporary password is generated on the server.", adminNameLabel:"Name:", adminUsernameLabel:"Username:", adminPasswordLabel:"Temporary password:", adminSendWhatsapp:"Send via WhatsApp →", adminReviewSend:"WhatsApp opens with the complete message. Review it and tap Send. Credentials are shown once; save or send them before leaving this page.", adminExistingCompetition:"Existing competition ID (leave blank to create)", adminCompetitionUuid:"UUID for an existing competition", adminDraftAgeBand:"The example age band is a draft placeholder only. Replace it with competition-owner-approved age boundaries before saving. Saving creates a draft; it does not open registration.", adminSavingSecure:"Saving securely…", adminSelectAnswer:"Select one answer", adminYourAnswer:"Your answer", examIncomplete:"പരീക്ഷാ സേവനത്തിൽ നിന്ന് അപൂർണ്ണ സെഷൻ ലഭിച്ചു.", examRestored:"പരീക്ഷാ സെഷൻ പുനഃസ്ഥാപിച്ചു. ഔദ്യോഗിക സമയപരിധി മത്സരം സെർവർ നിയന്ത്രിക്കുന്നു.", examStartFailed:"പരീക്ഷ ആരംഭിക്കാനായില്ല.", examOfflineRead:"ഓഫ്‌ലൈനിൽ സംരക്ഷിച്ച ഉത്തരങ്ങൾ വായിക്കാനായില്ല. ഈ ടാബ് തുറന്നുവെച്ച് തുടരുന്നതിന് മുമ്പ് സഹായകേന്ദ്രവുമായി ബന്ധപ്പെടുക.", examSavedLocal:"ഉപകരണത്തിലെ സംഭരണം നിറഞ്ഞു. പുതുക്കിയാൽ ഏറ്റവും പുതിയ ഉത്തരം നഷ്ടപ്പെടാം.", examSavedServer:"നിലവിലെ എല്ലാ ഉത്തരങ്ങളും മത്സരം സെർവറിൽ സംരക്ഷിച്ചു.", examAutosaveFailed:"ഓട്ടോസേവ് പരാജയപ്പെട്ടു; ഉപകരണത്തിലെ ഉത്തരങ്ങൾ നിലനിർത്തിയിട്ടുണ്ട്.", examTimeUpSending:"സമയം കഴിഞ്ഞു. സംരക്ഷിച്ച ഉത്തരങ്ങൾ മത്സരം സെർവറിലേക്ക് അയയ്ക്കുന്നു…", examExpiredModeration:"സമയം കഴിഞ്ഞു. നിങ്ങളുടെ ശ്രമം പരിശോധനയ്ക്കായി മത്സരം സെർവറിലേക്ക് സമർപ്പിച്ചു.", examAutoSubmitFailed:"സ്വയമേവ സമർപ്പിച്ചത് സ്ഥിരീകരിക്കാനായില്ല. വീണ്ടും കണക്റ്റ് ചെയ്ത് മത്സരം സഹായകേന്ദ്രവുമായി ബന്ധപ്പെടുക.", examConfirmSubmit:"ഇപ്പോൾ ഉത്തരങ്ങൾ സമർപ്പിക്കണോ? സമർപ്പിച്ച ശേഷം മാറ്റാനാവില്ല.", examReceivedModeration:"നിങ്ങളുടെ സമർപ്പണം ലഭിച്ചു. ഔദ്യോഗിക പരിശോധന കഴിയുന്നതുവരെ ഫലങ്ങൾ പ്രസിദ്ധീകരിക്കില്ല.", examSubmitFailed:"സമർപ്പണം പരാജയപ്പെട്ടു. വീണ്ടും ശ്രമിക്കാൻ നിങ്ങളുടെ സംരക്ഷിച്ച ഉത്തരങ്ങൾ ലഭ്യമാണ്.", examAuthNotConfigured:"ഈ ഡിപ്ലോയ്മെന്റിൽ മത്സരത്തിനുള്ള പ്രത്യേക പ്രാമാണീകരണ കണക്ഷൻ ക്രമീകരിച്ചിട്ടില്ല.", examParticipant:"പങ്കെടുക്കുന്നയാൾ", examEligibility:"യോഗ്യത:", examRegistration:"രജിസ്ട്രേഷൻ:", examStarts:"ആരംഭം:", examScheduleTBA:"സമയക്രമം പിന്നീട് അറിയിക്കും", examServerListNote:"ഈ പട്ടിക നിങ്ങളുടെ സൈൻ-ഇൻ അക്കൗണ്ടിനായി മാത്രം സെർവർ സൃഷ്ടിക്കുന്നു. പരീക്ഷ തുടങ്ങുമ്പോൾ യോഗ്യതയും സമയനിയമങ്ങളും വീണ്ടും പരിശോധിക്കും.", examDeadline:"സെർവർ സമയപരിധി:", examAttempt:"ശ്രമം:", examDeadlinePassed:"കാണിച്ച സമയപരിധി കഴിഞ്ഞു. തിരുത്തലും സമർപ്പണവും പ്രവർത്തനരഹിതമാണ്; സെർവർ ശ്രമം അന്തിമമാക്കാൻ വീണ്ടും കണക്റ്റ് ചെയ്യുക.", examLocalPending:"നെറ്റ്‌വർക്ക് തടസ്സത്തിൽ കാത്തിരിക്കുന്ന ഉത്തരങ്ങൾ ഈ ഉപകരണത്തിൽ സൂക്ഷിക്കും. സംരക്ഷിച്ചതായി കണക്കാക്കാൻ സെർവർ സ്ഥിരീകരണം ആവശ്യമാണ്.", homeEyebrow:"VATTAMS · സോറോബൻ ചലഞ്ച്", homeJourney:"നിങ്ങളുടെ ചാമ്പ്യൻഷിപ്പ് യാത്ര", homeTitle:"ആത്മവിശ്വാസത്തോടെ മത്സരിക്കുക.", homeStatus:"മത്സര രജിസ്ട്രേഷൻ സജ്ജീകരണം ആവശ്യമാണ്", homeRegister:"രജിസ്ട്രേഷൻ", homeRegisterText:"ആവശ്യമായിടത്ത് വിദ്യാർത്ഥിയുടെയും രക്ഷിതാവിന്റെയും വിവരങ്ങളോടെ മത്സര പ്രൊഫൈൽ സൃഷ്ടിക്കുക.", homeVerify:"പരിശോധന", homeVerifyText:"പ്രായയോഗ്യതയും രജിസ്ട്രേഷൻ നിലയും ഞങ്ങളുടെ ടീം പരിശോധിക്കും.", homeChallenge:"ചലഞ്ചിൽ പങ്കെടുക്കുക", homeChallengeText:"നിശ്ചയിച്ച സമയത്ത് പരീക്ഷ എഴുതുക. നിങ്ങളുടെ പുരോഗതി സുരക്ഷിതമായി സംരക്ഷിച്ച് വീണ്ടെടുക്കാം.", homeResults:"ഫലങ്ങൾ കാണുക", homeResultsText:"ഫലങ്ങളും സർട്ടിഫിക്കറ്റുകളും പ്രസിദ്ധീകരിക്കുന്നതിന് മുമ്പ് സ്കോറുകൾ പരിശോധിച്ച് അംഗീകരിക്കും.", homeIntegrity:"മത്സരത്തിന്റെ സത്യസന്ധതയ്ക്ക് മുൻഗണന", homeIntegrityText:"ഔദ്യോഗിക ചോദ്യപേപ്പറുകളും ഉത്തരസൂചികകളും ഇവിടെ പ്രദർശിപ്പിക്കില്ല. സുരക്ഷയും ഉള്ളടക്ക പരിശോധനയും പൂർത്തിയായ ശേഷമേ പരീക്ഷ, സ്കോറിംഗ്, രജിസ്ട്രേഷൻ സേവനങ്ങൾ പ്രവർത്തിക്കൂ.", homeRegistrationInfo:"രജിസ്ട്രേഷൻ വിവരങ്ങൾ", homeProofSoroban:"യഥാർത്ഥ സോറോബൻ", homeProofOnline:"നിശ്ചയിച്ച ചലഞ്ച്", homeProofSecure:"പരിശോധിച്ച ഫലങ്ങൾ", homeMethod:"ജാപ്പനീസ് രീതി", homePortal:"മത്സര പോർട്ടൽ", homeUpper:"മുകളിലെ മണി · മൂല്യം 5", homeLower:"താഴെയുള്ള മണികൾ · ഓരോന്നിനും 1", homeCount:"എണ്ണുക", homeCalculate:"കണക്കാക്കുക", homeExcel:"മികവ് പുലർത്തുക", languageLabel:"ഭാഷ", homeAria:"VATTAMS അബാക്കസ് ഹോം", homeFooter:"സ്വതന്ത്ര ഓൺലൈൻ മത്സര പ്ലാറ്റ്ഫോം", competitionTitle:"പ്രായവിഭാഗം അനുസരിച്ചുള്ള മത്സരക്രമം", competitionNotice:"ഇന്ത്യയിൽ ഉള്ളവർക്ക് മാത്രം · രജിസ്ട്രേഷൻ 29 ഡിസംബർ 2026 രാത്രി 12:00 IST-ന് ആരംഭിക്കും", competitionIntro:"അന്താരാഷ്ട്ര നിലവാരത്തിലുള്ള മത്സരരീതി. ഇന്ത്യയിൽ ഉള്ളവർക്ക് മാത്രമേ പങ്കെടുക്കാനാകൂ. ഇന്ത്യൻ മൊബൈൽ (+91), INR പേയ്മെന്റ്, IST സമയക്രമം എന്നിവ ബാധകം.", competitionFee:"മുൻകൂർ പേയ്മെന്റ് 29 ഡിസംബർ രാത്രി 12:00 IST-ന് ആരംഭിക്കും. ആകെ ₹1,198 · മുൻകൂർ ₹399 · ഹാൾ ടിക്കറ്റിന് മുമ്പ് ബാക്കി ₹799.", competitionDates:"അവസാന തീയതി: 9 ജനുവരി 2027, രാത്രി 11:59 IST · പ്രായം കണക്കാക്കുന്ന തീയതി: 26 ജനുവരി 2027 · മത്സരം: 14 ഫെബ്രുവരി 2027.", batchTimes:"ബാച്ച് സമയങ്ങൾ · 14 ഫെബ്രുവരി 2027 (IST)", ageQuestions:"ഓരോ പ്രായവിഭാഗത്തിനും 30 ചോദ്യങ്ങൾ. സമയക്രമം R2 പൈലറ്റ് രേഖ അനുസരിച്ചാണ്.", batchLabel:"ബാച്ച്", questionsLabel:"ചോദ്യങ്ങൾ", upToAge8:"8 വയസ്സ് വരെ", agesLabel:"പ്രായം", minutesShort:"മിനിറ്റ്", secondsShort:"സെക്കൻഡ്", approvedOnly:"അംഗീകരിച്ച രജിസ്ട്രേഷനുകൾക്ക് മാത്രമേ പരീക്ഷ എഴുതാനാകൂ.", serverTiming:"ആരംഭസമയവും സമയപരിധിയും സർവർ നിശ്ചയിക്കുന്നു.", noKeys:"ഉത്തരസൂചികയോ സ്കോറിംഗ് വിവരങ്ങളോ ഇല്ലാതെയാണ് ചോദ്യങ്ങൾ നൽകുന്നത്.", recoverAnswers:"നെറ്റ്‌വർക്ക് തടസ്സത്തിന് ശേഷം ഉത്തരങ്ങൾ വീണ്ടെടുക്കാം.", finalSubmit:"അന്തിമ സമർപ്പണം സർവറിൽ ലോക്ക് ചെയ്ത് വിലയിരുത്തും.", resultsModerated:"പരിശോധനയ്ക്കും അംഗീകാരത്തിനും ശേഷമേ ഫലങ്ങൾ പ്രസിദ്ധീകരിക്കൂ.", noExam:"ഇപ്പോൾ ലൈവ് പരീക്ഷ തുറന്നിട്ടില്ല · സമയക്രമം പൈലറ്റ് അടിസ്ഥാനത്തിൽ", helpEyebrow:"നീതിയുക്ത മത്സരം & സഹായം", helpTitle:"നിയമങ്ങളും പങ്കാളികൾക്കുള്ള സഹായവും", helpIntro:"ഇത് അന്താരാഷ്ട്ര നിലവാരത്തിലുള്ള മത്സരരീതിയാണ്; ഇപ്പോൾ ഇന്ത്യയിൽ ഉള്ളവർക്കായി മാത്രമാണ്. രജിസ്ട്രേഷൻ സഹായത്തിന് ഇന്ത്യൻ 10 അക്ക മൊബൈൽ (+91) ആവശ്യമാണ്. ഫീസ് INR-ൽ, ഇന്ത്യൻ UPI വഴി; സമയക്രമം IST അനുസരിച്ച്.", helpRules:"മത്സര തീയതി, ഫീസ്, പ്രായവിഭാഗങ്ങൾ, അനുവദിച്ച ഉപകരണങ്ങൾ, പ്രവേശന സൗകര്യങ്ങൾ, ശ്രമനിയമങ്ങൾ എന്നിവ ഔദ്യോഗിക നിയമങ്ങളിൽ പ്രസിദ്ധീകരിക്കും.", helpPrivacy:"മത്സരസഹായം വാഗ്ദാനം ചെയ്യുന്നവരോടും പാസ്‌വേഡ്, OTP, സ്വകാര്യ ഉത്തരങ്ങൾ എന്നിവ പങ്കിടരുത്.", accountEyebrow:"പങ്കാളിയുടെ പ്രവേശനം", accountTitle:"ഉപയോക്തൃനാമവും പാസ്‌വേഡും ഉപയോഗിച്ച് ലോഗിൻ", accountConnection:"Supabase കണക്ഷൻ ആവശ്യമാണ്", accountSigned:"നിങ്ങൾ ലോഗിൻ ചെയ്തിട്ടുണ്ട്. രജിസ്ട്രേഷൻ യോഗ്യതയ്ക്കും പരീക്ഷാ പ്രവേശനത്തിനും അഡ്മിൻ അംഗീകാരം ആവശ്യമാണ്.", signOut:"ലോഗ് ഔട്ട്", username:"ഉപയോക്തൃനാമം", password:"പാസ്‌വേഡ്", usernamePlaceholder:"നിങ്ങളുടെ ഉപയോക്തൃനാമം", passwordPlaceholder:"അഡ്മിൻ നൽകിയ പാസ്‌വേഡ്", signIn:"ലോഗിൻ", signingIn:"ലോഗിൻ ചെയ്യുന്നു…", accountPolicy:"അക്കൗണ്ടുകൾ മത്സര അഡ്മിൻ മാത്രമാണ് സൃഷ്ടിച്ച് നൽകുന്നത്. പൊതുവായ സൈൻ-അപ്പ് പ്രവർത്തനരഹിതമാണ്.", signedInOk:"വിജയകരമായി ലോഗിൻ ചെയ്തു.", signedOut:"ലോഗ് ഔട്ട് ചെയ്തു.", signOutFailed:"ലോഗ് ഔട്ട് ചെയ്യാനായില്ല. ദയവായി വീണ്ടും ശ്രമിക്കുക.", invalidLogin:"ഉപയോക്തൃനാമമോ പാസ്‌വേഡോ തെറ്റാണ്, അല്ലെങ്കിൽ അക്കൗണ്ട് സജീവമല്ല.", examEyebrow:"ലൈവ് മത്സരം · പങ്കാളിയുടെ പരീക്ഷാമുറി", examTitle:"ഔദ്യോഗിക സോറോബൻ ചലഞ്ച്", examAuth:"ഈ ഡിപ്ലോയ്മെന്റിൽ മത്സരത്തിന്റെ ഓതന്റിക്കേഷൻ കണക്ഷൻ ക്രമീകരിച്ചിട്ടില്ല.", examSignIn:"പരീക്ഷാമുറിയിൽ പ്രവേശിക്കുന്നതിന് മുമ്പ് സ്ഥിരീകരിച്ച പങ്കാളി അക്കൗണ്ടിൽ ലോഗിൻ ചെയ്യുക.", examGoSignIn:"സുരക്ഷിത ലോഗിനിലേക്ക് പോകുക", examList:"നിങ്ങൾ രജിസ്റ്റർ ചെയ്ത മത്സരങ്ങൾ", examLoading:"നിങ്ങളുടെ സുരക്ഷിത മത്സരപ്പട്ടിക ലോഡ് ചെയ്യുന്നു…", examEmpty:"ഈ അക്കൗണ്ടുമായി സ്ഥിരീകരിച്ച മത്സര എൻട്രി ബന്ധിപ്പിച്ചിട്ടില്ല. പരീക്ഷ കാണുന്നതിന് മുമ്പ് യോഗ്യത അംഗീകരിക്കണം.", examStart:"പരീക്ഷ ആരംഭിക്കുക / തുടരുക", examClosed:"പരീക്ഷ ഇതുവരെ തുറന്നിട്ടില്ല", examSave:"ഇപ്പോൾ സേവ് ചെയ്യുക", examSubmit:"അന്തിമ ഉത്തരങ്ങൾ സമർപ്പിക്കുക", examSubmitting:"സമർപ്പിക്കുന്നു…", examSubmitted:"സമർപ്പിച്ചു", examOffline:"ഓഫ്‌ലൈൻ · ഉത്തരങ്ങൾ ക്യൂവിലാണ്", examConnected:"കണക്റ്റ് ചെയ്തു"
};

const adminTranslations: Record<Language, Record<string, string>> = {
  en: { adminTitle:"Competition administration", adminIntro:"Only verified accounts with an active staff role can use these server-checked actions.", adminWorkspace:"RESTRICTED STAFF WORKSPACE", firstSetup:"First-time Admin setup", staffLogin:"Admin / Staff sign in", createFirst:"Create first Admin", signIn:"Sign in", signOut:"Sign out", noRole:"Staff access not assigned", accountCreator:"Create Staff / Participant request", createKarthika:"Create Karthika · Account Creator", replaceKarthika:"Replace Karthika account", allAccounts:"All User Accounts", pendingApprovals:"Pending account approvals", createAccount:"Create user account · Auto credentials", configuration:"Competition configuration", batchAllocation:"Approved students · Batch allocation", enquiries:"Registration enquiries · Login support", pendingPayments:"UPI payment verification", adminBrowserRoleNote:"Access is never granted by a browser role setting.", supabaseRequired:"Supabase configuration required", checkingStaff:"Checking secure staff access…", secretPlaceholder:"Secret configured in Supabase", signingIn:"Signing in…", submitForApproval:"Submit for Admin approval", replaceKarthikaAction:"Remove old & create new Karthika account", loading:"Loading…", userFullName:"User's full name", reject:"Reject", enquiryIntro:"People who saved their name, mobile, age and email before signing in.", age:"Age", username:"Username", password:"Password", signedInAs:"Signed in as", noStaffRoleHelp:"Your account is authenticated, but it has no active staff role. Contact the super admin to request access.", recipientWhatsapp:"Recipient WhatsApp number (+91)", noLoginUntilApproval:"No login access or password is issued until the main Admin approves.", createKarthikaAccount:"Create Karthika account", deactivate:"Deactivate", activate:"Activate", fullNamePlaceholder:"Full name", batchLoading:"Loading…", ageGroupPending:"Age group pending", notAssigned:"Not assigned", noBatchStudents:"No approved and confirmed students are available for batch allocation.", verifyBankNote:"Verify the transaction in the receiving bank / UPI account before approving. Submitted references remain pending until checked.", prebooking:"Pre-booking", balance:"Balance", rejectPayment:"Reject", approveEligibility:"Approve eligibility", rejectEligibility:"Reject eligibility", mobileLabel:"Mobile", emailLabel:"Email", receivedLabel:"Received", submittedLabel:"Submitted", registrationLabel:"Registration", participant:"Participant", upiReference:"UPI reference", submitting:"Submitting…" , paymentTitle:"R2 pre-booking payment",totalFee:"Total fee ₹1,198",paymentBreakdown:"Pre-booking ₹399 + registration fee ₹799 · Total ₹1,198",balanceDue:"Balance ₹799 is due before Hall Ticket issuance.",payUsingUpi:"Pay ₹399 using UPI app ↗",utrLabel:"UPI transaction ID / UTR",utrPlaceholder:"Enter transaction reference after payment",submitPaymentReference:"Submit payment reference",paymentNote:"Do not submit until payment is completed. Payment is not confirmed until an admin verifies the UPI transaction.",paymentPolicy:"Payment is confirmed only after the competition admin verifies the amount in the receiving account; the admin's verification decision is final. VATTAMS is not responsible for payment delays or failures caused by bank, UPI app or network issues. If the remaining ₹799 is not paid before Hall Ticket issuance, the ₹399 pre-booking amount is non-refundable.",paymentSaved:"Payment reference submitted for admin verification.",paymentSaveFailed:"Payment reference was not confirmed as saved. Please check status before retrying.",paymentSubmitting:"Submitting payment…",paymentOpenLater:"Registration process completed · Payment not open yet",paymentOpensMessage:"Your registration reference is saved. UPI QR and payment link will open on 29 December 2026 at 12:00 AM IST.",paymentFinalStep:"Complete all registration and account steps now. Payment is the final step.",scanUpi:"Scan to pay ₹399 by UPI" },
  ta: { adminTitle:"போட்டி நிர்வாகம்", adminIntro:"சரிபார்க்கப்பட்டு செயலில் உள்ள பணியாளர் அனுமதி பெற்ற கணக்குகள் மட்டுமே இந்தச் செயல்களைப் பயன்படுத்த முடியும்.", adminWorkspace:"கட்டுப்படுத்தப்பட்ட பணியாளர் பகுதி", firstSetup:"முதல் முறை நிர்வாகி அமைப்பு", staffLogin:"நிர்வாகி / பணியாளர் உள்நுழைவு", createFirst:"முதல் நிர்வாகியை உருவாக்கு", signIn:"உள்நுழை", signOut:"வெளியேறு", noRole:"பணியாளர் அனுமதி வழங்கப்படவில்லை", accountCreator:"பணியாளர் / பங்கேற்பாளர் கோரிக்கை உருவாக்கு", createKarthika:"கார்த்திகா · கணக்கு உருவாக்குநர்", replaceKarthika:"கார்த்திகா கணக்கை மாற்று", allAccounts:"அனைத்து பயனர் கணக்குகள்", pendingApprovals:"நிலுவை கணக்கு ஒப்புதல்கள்", createAccount:"பயனர் கணக்கு உருவாக்கு · தானியங்கி விவரங்கள்", configuration:"போட்டி அமைப்புகள்", batchAllocation:"ஒப்புதல் பெற்ற மாணவர்கள் · பேட்ச் ஒதுக்கீடு", enquiries:"பதிவு விசாரணைகள் · உள்நுழைவு உதவி", pendingPayments:"UPI கட்டண சரிபார்ப்பு", adminBrowserRoleNote:"உலாவி அமைப்பில் உள்ள role மூலம் அனுமதி வழங்கப்படாது.", supabaseRequired:"Supabase அமைப்பு தேவை", checkingStaff:"பாதுகாப்பான பணியாளர் அணுகல் சரிபார்க்கப்படுகிறது…", secretPlaceholder:"Supabase-ல் அமைக்கப்பட்ட ரகசியக் குறியீடு", signingIn:"உள்நுழைகிறது…", submitForApproval:"நிர்வாகி ஒப்புதலுக்கு சமர்ப்பி", replaceKarthikaAction:"பழைய கணக்கை நீக்கி புதிய கார்த்திகா கணக்கை உருவாக்கு", loading:"ஏற்றப்படுகிறது…", userFullName:"பயனரின் முழுப் பெயர்", reject:"நிராகரி", enquiryIntro:"உள்நுழைவதற்கு முன் பெயர், மொபைல், வயது, மின்னஞ்சல் வழங்கியவர்கள்.", age:"வயது", username:"பயனர் பெயர்", password:"கடவுச்சொல்", signedInAs:"உள்நுழைந்த கணக்கு", noStaffRoleHelp:"உங்கள் கணக்கு சரிபார்க்கப்பட்டது; ஆனால் செயலில் உள்ள பணியாளர் அனுமதி இல்லை. அனுமதிக்காக முதன்மை நிர்வாகியைத் தொடர்புகொள்ளவும்.", recipientWhatsapp:"பெறுநரின் WhatsApp எண் (+91)", noLoginUntilApproval:"முதன்மை நிர்வாகி ஒப்புதல் அளிக்கும் வரை உள்நுழைவு அல்லது கடவுச்சொல் வழங்கப்படாது.", createKarthikaAccount:"கார்த்திகா கணக்கை உருவாக்கு", deactivate:"செயலிழக்கச் செய்", activate:"செயல்படுத்து", fullNamePlaceholder:"முழுப் பெயர்", batchLoading:"ஏற்றப்படுகிறது…", ageGroupPending:"வயது பிரிவு நிலுவையில்", notAssigned:"ஒதுக்கப்படவில்லை", noBatchStudents:"பேட்ச் ஒதுக்கீட்டிற்கு ஒப்புதல் பெற்ற மாணவர்கள் இல்லை.", verifyBankNote:"ஒப்புதல் அளிக்கும் முன் பெறும் வங்கி / UPI கணக்கில் பரிவர்த்தனையைச் சரிபார்க்கவும். சரிபார்க்கும் வரை குறிப்புகள் நிலுவையில் இருக்கும்.", prebooking:"முன்பதிவு", balance:"மீதித் தொகை", rejectPayment:"நிராகரி", approveEligibility:"தகுதியை ஒப்புதல் செய்", rejectEligibility:"தகுதியை நிராகரி", mobileLabel:"மொபைல் எண்", emailLabel:"மின்னஞ்சல்", receivedLabel:"பெறப்பட்ட நேரம்", submittedLabel:"சமர்ப்பித்த நேரம்", registrationLabel:"பதிவு", participant:"பங்கேற்பாளர்", upiReference:"UPI பரிவர்த்தனை குறிப்பு", submitting:"சமர்ப்பிக்கிறது…" , paymentTitle:"R2 முன்பதிவுக் கட்டணம்",totalFee:"மொத்தக் கட்டணம் ₹1,198",paymentBreakdown:"முன்பதிவு ₹399 + பதிவுக் கட்டணம் ₹799 · மொத்தம் ₹1,198",balanceDue:"ஹால் டிக்கெட் வழங்குவதற்கு முன் மீதமுள்ள ₹799 செலுத்த வேண்டும்.",payUsingUpi:"UPI செயலி மூலம் ₹399 செலுத்து ↗",utrLabel:"UPI பரிவர்த்தனை எண் / UTR",utrPlaceholder:"பணம் செலுத்திய பிறகு பரிவர்த்தனை எண்ணை உள்ளிடவும்",submitPaymentReference:"கட்டணக் குறிப்பைச் சமர்ப்பி",paymentNote:"பணம் செலுத்திய பிறகே சமர்ப்பிக்கவும். நிர்வாகி சரிபார்த்த பிறகே கட்டணம் உறுதியாகும்.",paymentPolicy:"பெறப்படும் கணக்கில் தொகை வந்துள்ளதா என்பதைப் போட்டி நிர்வாகி சரிபார்த்த பிறகே கட்டணம் உறுதி செய்யப்படும்; நிர்வாகியின் சரிபார்ப்பு முடிவே இறுதியானது. வங்கி, UPI செயலி அல்லது இணைய இணைப்புச் சிக்கல்களால் ஏற்படும் தாமதம்/தோல்விக்கு VATTAMS பொறுப்பல்ல. ஹால் டிக்கெட் வழங்குவதற்கு முன் மீதமுள்ள ₹799 செலுத்தப்படாவிட்டால், ₹399 முன்பதிவுத் தொகை திரும்ப வழங்கப்படாது.",paymentSaved:"கட்டணக் குறிப்பு நிர்வாகச் சரிபார்ப்புக்கு அனுப்பப்பட்டது.",paymentSaveFailed:"கட்டணக் குறிப்பு சேமிக்கப்பட்டது உறுதியாகவில்லை. மீண்டும் முயற்சிக்கும் முன் நிலையைச் சரிபார்க்கவும்.",paymentSubmitting:"கட்டணம் சமர்ப்பிக்கப்படுகிறது…",paymentOpenLater:"பதிவு செயல்முறை முடிந்தது · கட்டணம் இன்னும் திறக்கப்படவில்லை",paymentOpensMessage:"உங்கள் பதிவு எண் சேமிக்கப்பட்டுள்ளது. UPI QR மற்றும் கட்டண இணைப்பு 29 டிசம்பர் 2026 நள்ளிரவு 12:00 மணிக்கு திறக்கப்படும்.",paymentFinalStep:"பதிவு மற்றும் கணக்கு படிகளை முடிக்கவும். கட்டணம் கடைசி படியாகும்.",scanUpi:"UPI மூலம் ₹399 செலுத்த ஸ்கேன் செய்யவும்" },
  hi: { adminTitle:"प्रतियोगिता प्रशासन", adminIntro:"केवल सक्रिय स्टाफ अनुमति वाले सत्यापित खाते इन कार्यों का उपयोग कर सकते हैं।", adminWorkspace:"सीमित स्टाफ कार्यक्षेत्र", firstSetup:"पहली बार एडमिन सेटअप", staffLogin:"एडमिन / स्टाफ लॉगिन", createFirst:"पहला एडमिन बनाएँ", signIn:"लॉगिन", signOut:"लॉगआउट", noRole:"स्टाफ अनुमति नहीं दी गई", accountCreator:"स्टाफ / प्रतिभागी अनुरोध बनाएँ", createKarthika:"कार्तिका · खाता निर्माता", replaceKarthika:"कार्तिका खाता बदलें", allAccounts:"सभी उपयोगकर्ता खाते", pendingApprovals:"लंबित खाता अनुमोदन", createAccount:"उपयोगकर्ता खाता बनाएँ · स्वचालित विवरण", configuration:"प्रतियोगिता कॉन्फ़िगरेशन", batchAllocation:"स्वीकृत छात्र · बैच आवंटन", enquiries:"पंजीकरण पूछताछ · लॉगिन सहायता", pendingPayments:"UPI भुगतान सत्यापन", adminBrowserRoleNote:"ब्राउज़र रोल सेटिंग से अनुमति नहीं दी जाती।", supabaseRequired:"Supabase कॉन्फ़िगरेशन आवश्यक है", checkingStaff:"सुरक्षित स्टाफ पहुँच जाँची जा रही है…", secretPlaceholder:"Supabase में कॉन्फ़िगर किया गया सीक्रेट", signingIn:"लॉगिन हो रहा है…", submitForApproval:"एडमिन अनुमोदन के लिए जमा करें", replaceKarthikaAction:"पुराना हटाकर नया कार्तिका खाता बनाएँ", loading:"लोड हो रहा है…", userFullName:"उपयोगकर्ता का पूरा नाम", reject:"अस्वीकार करें", enquiryIntro:"जिन लोगों ने लॉगिन से पहले नाम, मोबाइल, आयु और ईमेल दिया।", age:"आयु", username:"उपयोगकर्ता नाम", password:"पासवर्ड", signedInAs:"लॉगिन खाता", noStaffRoleHelp:"आपका खाता प्रमाणित है, लेकिन सक्रिय स्टाफ अनुमति नहीं है। पहुँच के लिए सुपर एडमिन से संपर्क करें।", recipientWhatsapp:"प्राप्तकर्ता WhatsApp नंबर (+91)", noLoginUntilApproval:"मुख्य एडमिन की मंज़ूरी तक लॉगिन या पासवर्ड नहीं दिया जाएगा।", createKarthikaAccount:"कार्तिका खाता बनाएँ", deactivate:"निष्क्रिय करें", activate:"सक्रिय करें", fullNamePlaceholder:"पूरा नाम", batchLoading:"लोड हो रहा है…", ageGroupPending:"आयु समूह लंबित", notAssigned:"आवंटित नहीं", noBatchStudents:"बैच आवंटन के लिए कोई स्वीकृत छात्र उपलब्ध नहीं है।", verifyBankNote:"अनुमोदन से पहले प्राप्तकर्ता बैंक / UPI खाते में लेनदेन जाँचें। जाँच तक संदर्भ लंबित रहेगा।", prebooking:"प्री-बुकिंग", balance:"शेष राशि", rejectPayment:"अस्वीकार करें", approveEligibility:"पात्रता मंज़ूर करें", rejectEligibility:"पात्रता अस्वीकार करें", mobileLabel:"मोबाइल", emailLabel:"ईमेल", receivedLabel:"प्राप्त हुआ", submittedLabel:"जमा किया गया", registrationLabel:"पंजीकरण", participant:"प्रतिभागी", upiReference:"UPI संदर्भ", submitting:"जमा हो रहा है…" , paymentTitle:"R2 अग्रिम पंजीकरण शुल्क",totalFee:"कुल शुल्क ₹1,198",paymentBreakdown:"अग्रिम ₹399 + पंजीकरण शुल्क ₹799 · कुल ₹1,198",balanceDue:"हॉल टिकट जारी होने से पहले शेष ₹799 जमा करें।",payUsingUpi:"UPI ऐप से ₹399 भुगतान करें ↗",utrLabel:"UPI लेनदेन ID / UTR",utrPlaceholder:"भुगतान के बाद लेनदेन संदर्भ दर्ज करें",submitPaymentReference:"भुगतान संदर्भ जमा करें",paymentNote:"भुगतान पूरा होने के बाद ही जमा करें। एडमिन सत्यापन के बाद ही भुगतान की पुष्टि होगी।",paymentPolicy:"प्राप्तकर्ता खाते में राशि की जाँच प्रतियोगिता एडमिन द्वारा किए जाने के बाद ही भुगतान की पुष्टि होगी; एडमिन का सत्यापन निर्णय अंतिम होगा। बैंक, UPI ऐप या नेटवर्क की समस्या से हुई देरी/विफलता के लिए VATTAMS जिम्मेदार नहीं होगा। हॉल टिकट जारी होने से पहले शेष ₹799 जमा न करने पर ₹399 अग्रिम राशि वापस नहीं की जाएगी।",paymentSaved:"भुगतान संदर्भ एडमिन सत्यापन के लिए भेजा गया।",paymentSaveFailed:"भुगतान संदर्भ सेव होने की पुष्टि नहीं हुई। दोबारा प्रयास से पहले स्थिति जांचें।",paymentSubmitting:"भुगतान जमा हो रहा है…",paymentOpenLater:"पंजीकरण प्रक्रिया पूरी · भुगतान अभी शुरू नहीं हुआ",paymentOpensMessage:"आपका पंजीकरण संदर्भ सेव है। UPI QR और भुगतान लिंक 29 दिसंबर 2026 को रात 12:00 बजे खुलेंगे।",paymentFinalStep:"पंजीकरण और खाता चरण पूरे करें। भुगतान अंतिम चरण है।",scanUpi:"UPI से ₹399 भुगतान करने के लिए स्कैन करें" },
  te: { adminTitle:"పోటీ నిర్వహణ", adminIntro:"క్రియాశీల సిబ్బంది అనుమతి ఉన్న ధృవీకరించిన ఖాతాలు మాత్రమే ఈ చర్యలను ఉపయోగించగలవు.", adminWorkspace:"పరిమిత సిబ్బంది విభాగం", firstSetup:"మొదటిసారి అడ్మిన్ సెటప్", staffLogin:"అడ్మిన్ / సిబ్బంది లాగిన్", createFirst:"మొదటి అడ్మిన్ సృష్టించండి", signIn:"లాగిన్", signOut:"లాగ్ అవుట్", noRole:"సిబ్బంది అనుమతి కేటాయించబడలేదు", accountCreator:"సిబ్బంది / పాల్గొనేవారి అభ్యర్థన సృష్టించండి", createKarthika:"కార్తిక · ఖాతా సృష్టికర్త", replaceKarthika:"కార్తిక ఖాతాను మార్చండి", allAccounts:"అన్ని వినియోగదారు ఖాతాలు", pendingApprovals:"పెండింగ్ ఖాతా ఆమోదాలు", createAccount:"వినియోగదారు ఖాతా సృష్టించండి · ఆటో వివరాలు", configuration:"పోటీ కాన్ఫిగరేషన్", batchAllocation:"ఆమోదించిన విద్యార్థులు · బ్యాచ్ కేటాయింపు", enquiries:"నమోదు విచారణలు · లాగిన్ సహాయం", pendingPayments:"UPI చెల్లింపు ధృవీకరణ", adminBrowserRoleNote:"బ్రౌజర్ రోల్ సెట్టింగ్ ద్వారా అనుమతి ఇవ్వబడదు.", supabaseRequired:"Supabase కాన్ఫిగరేషన్ అవసరం", checkingStaff:"సురక్షిత సిబ్బంది యాక్సెస్ తనిఖీ అవుతోంది…", secretPlaceholder:"Supabaseలో కాన్ఫిగర్ చేసిన రహస్య కోడ్", signingIn:"లాగిన్ అవుతోంది…", submitForApproval:"అడ్మిన్ ఆమోదానికి సమర్పించండి", replaceKarthikaAction:"పాత ఖాతాను తొలగించి కొత్త కార్తిక ఖాతాను సృష్టించండి", loading:"లోడ్ అవుతోంది…", userFullName:"వినియోగదారి పూర్తి పేరు", reject:"తిరస్కరించండి", enquiryIntro:"లాగిన్‌కు ముందు పేరు, మొబైల్, వయస్సు, ఇమెయిల్ ఇచ్చినవారు.", age:"వయస్సు", username:"వినియోగదారు పేరు", password:"పాస్‌వర్డ్", signedInAs:"లాగిన్ ఖాతా", noStaffRoleHelp:"మీ ఖాతా ధృవీకరించబడింది, కానీ క్రియాశీల సిబ్బంది అనుమతి లేదు. యాక్సెస్ కోసం సూపర్ అడ్మిన్‌ను సంప్రదించండి.", recipientWhatsapp:"గ్రహీత WhatsApp నంబర్ (+91)", noLoginUntilApproval:"ప్రధాన అడ్మిన్ ఆమోదించే వరకు లాగిన్ లేదా పాస్‌వర్డ్ ఇవ్వబడదు.", createKarthikaAccount:"కార్తిక ఖాతాను సృష్టించండి", deactivate:"నిష్క్రియం చేయండి", activate:"సక్రియం చేయండి", fullNamePlaceholder:"పూర్తి పేరు", batchLoading:"లోడ్ అవుతోంది…", ageGroupPending:"వయస్సు సమూహం పెండింగ్‌లో ఉంది", notAssigned:"కేటాయించలేదు", noBatchStudents:"బ్యాచ్ కేటాయింపుకు ఆమోదించిన విద్యార్థులు లేరు.", verifyBankNote:"ఆమోదించే ముందు స్వీకరించే బ్యాంక్ / UPI ఖాతాలో లావాదేవీని తనిఖీ చేయండి. తనిఖీ చేసే వరకు రిఫరెన్స్ పెండింగ్‌లో ఉంటుంది.", prebooking:"ప్రీ-బుకింగ్", balance:"మిగిలిన మొత్తం", rejectPayment:"తిరస్కరించండి", approveEligibility:"అర్హతను ఆమోదించండి", rejectEligibility:"అర్హతను తిరస్కరించండి", mobileLabel:"మొబైల్", emailLabel:"ఇమెయిల్", receivedLabel:"అందిన సమయం", submittedLabel:"సమర్పించిన సమయం", registrationLabel:"నమోదు", participant:"పాల్గొనేవారు", upiReference:"UPI రిఫరెన్స్", submitting:"సమర్పిస్తోంది…" , paymentTitle:"R2 ముందస్తు నమోదు చెల్లింపు",totalFee:"మొత్తం ఫీజు ₹1,198",paymentBreakdown:"ముందస్తు ₹399 + నమోదు ఫీజు ₹799 · మొత్తం ₹1,198",balanceDue:"హాల్ టికెట్ జారీకి ముందు మిగిలిన ₹799 చెల్లించాలి.",payUsingUpi:"UPI యాప్ ద్వారా ₹399 చెల్లించండి ↗",utrLabel:"UPI లావాదేవీ ID / UTR",utrPlaceholder:"చెల్లింపు తర్వాత లావాదేవీ సూచన నమోదు చేయండి",submitPaymentReference:"చెల్లింపు సూచన సమర్పించండి",paymentNote:"చెల్లింపు పూర్తయ్యాక మాత్రమే సమర్పించండి. అడ్మిన్ ధృవీకరించిన తర్వాతే చెల్లింపు నిర్ధారించబడుతుంది.",paymentPolicy:"స్వీకరించే ఖాతాలో మొత్తం జమైందో లేదో పోటీ అడ్మిన్ ధృవీకరించిన తర్వాతే చెల్లింపు నిర్ధారించబడుతుంది; అడ్మిన్ ధృవీకరణ నిర్ణయమే తుది నిర్ణయం. బ్యాంక్, UPI యాప్ లేదా నెట్‌వర్క్ సమస్యల వల్ల కలిగే ఆలస్యం/విఫలానికి VATTAMS బాధ్యత వహించదు. హాల్ టికెట్ జారీకి ముందు మిగిలిన ₹799 చెల్లించకపోతే ₹399 ముందస్తు మొత్తం తిరిగి ఇవ్వబడదు.",paymentSaved:"చెల్లింపు సూచన అడ్మిన్ ధృవీకరణకు పంపబడింది.",paymentSaveFailed:"చెల్లింపు సూచన సేవ్ అయినట్లు నిర్ధారణ కాలేదు. మళ్లీ ప్రయత్నించే ముందు స్థితిని తనిఖీ చేయండి.",paymentSubmitting:"చెల్లింపు సమర్పిస్తోంది…",paymentOpenLater:"నమోదు ప్రక్రియ పూర్తయింది · చెల్లింపు ఇంకా ప్రారంభం కాలేదు",paymentOpensMessage:"మీ నమోదు సూచన సేవ్ అయింది. UPI QR మరియు చెల్లింపు లింక్ 29 డిసెంబర్ 2026 రాత్రి 12:00 గంటలకు తెరుచుకుంటాయి.",paymentFinalStep:"నమోదు మరియు ఖాతా దశలను పూర్తి చేయండి. చెల్లింపు చివరి దశ.",scanUpi:"UPI ద్వారా ₹399 చెల్లించడానికి స్కాన్ చేయండి" },
  kn: { adminTitle:"ಸ್ಪರ್ಧೆಯ ನಿರ್ವಹಣೆ", adminIntro:"ಸಕ್ರಿಯ ಸಿಬ್ಬಂದಿ ಅನುಮತಿ ಹೊಂದಿರುವ ಪರಿಶೀಲಿತ ಖಾತೆಗಳು ಮಾತ್ರ ಈ ಕಾರ್ಯಗಳನ್ನು ಬಳಸಬಹುದು.", adminWorkspace:"ನಿರ್ಬಂಧಿತ ಸಿಬ್ಬಂದಿ ವಿಭಾಗ", firstSetup:"ಮೊದಲ ಬಾರಿಗೆ ನಿರ್ವಾಹಕ ಸೆಟಪ್", staffLogin:"ನಿರ್ವಾಹಕ / ಸಿಬ್ಬಂದಿ ಲಾಗಿನ್", createFirst:"ಮೊದಲ ನಿರ್ವಾಹಕರನ್ನು ರಚಿಸಿ", signIn:"ಲಾಗಿನ್", signOut:"ಲಾಗ್ ಔಟ್", noRole:"ಸಿಬ್ಬಂದಿ ಅನುಮತಿ ನೀಡಲಾಗಿಲ್ಲ", accountCreator:"ಸಿಬ್ಬಂದಿ / ಭಾಗವಹಿಸುವವರ ವಿನಂತಿ ರಚಿಸಿ", createKarthika:"ಕಾರ್ತಿಕಾ · ಖಾತೆ ರಚನೆಗಾರ", replaceKarthika:"ಕಾರ್ತಿಕಾ ಖಾತೆಯನ್ನು ಬದಲಾಯಿಸಿ", allAccounts:"ಎಲ್ಲಾ ಬಳಕೆದಾರ ಖಾತೆಗಳು", pendingApprovals:"ಬಾಕಿ ಖಾತೆ ಅನುಮೋದನೆಗಳು", createAccount:"ಬಳಕೆದಾರ ಖಾತೆ ರಚಿಸಿ · ಸ್ವಯಂ ವಿವರಗಳು", configuration:"ಸ್ಪರ್ಧೆಯ ಸಂರಚನೆ", batchAllocation:"ಅನುಮೋದಿತ ವಿದ್ಯಾರ್ಥಿಗಳು · ಬ್ಯಾಚ್ ಹಂಚಿಕೆ", enquiries:"ನೋಂದಣಿ ವಿಚಾರಣೆಗಳು · ಲಾಗಿನ್ ಸಹಾಯ", pendingPayments:"UPI ಪಾವತಿ ಪರಿಶೀಲನೆ", adminBrowserRoleNote:"ಬ್ರೌಸರ್ ರೋಲ್ ಸೆಟ್ಟಿಂಗ್ ಮೂಲಕ ಅನುಮತಿ ನೀಡಲಾಗುವುದಿಲ್ಲ.", supabaseRequired:"Supabase ಸಂರಚನೆ ಅಗತ್ಯವಿದೆ", checkingStaff:"ಸುರಕ್ಷಿತ ಸಿಬ್ಬಂದಿ ಪ್ರವೇಶ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…", secretPlaceholder:"Supabaseನಲ್ಲಿ ಹೊಂದಿಸಿದ ರಹಸ್ಯ ಕೋಡ್", signingIn:"ಲಾಗಿನ್ ಆಗುತ್ತಿದೆ…", submitForApproval:"ನಿರ್ವಾಹಕರ ಅನುಮೋದನೆಗೆ ಸಲ್ಲಿಸಿ", replaceKarthikaAction:"ಹಳೆಯ ಖಾತೆ ತೆಗೆದು ಹೊಸ ಕಾರ್ತಿಕಾ ಖಾತೆ ರಚಿಸಿ", loading:"ಲೋಡ್ ಆಗುತ್ತಿದೆ…", userFullName:"ಬಳಕೆದಾರರ ಪೂರ್ಣ ಹೆಸರು", reject:"ತಿರಸ್ಕರಿಸಿ", enquiryIntro:"ಲಾಗಿನ್‌ಗೆ ಮೊದಲು ಹೆಸರು, ಮೊಬೈಲ್, ವಯಸ್ಸು ಮತ್ತು ಇಮೇಲ್ ನೀಡಿದವರು.", age:"ವಯಸ್ಸು", username:"ಬಳಕೆದಾರ ಹೆಸರು", password:"ಪಾಸ್‌ವರ್ಡ್", signedInAs:"ಲಾಗಿನ್ ಖಾತೆ", noStaffRoleHelp:"ನಿಮ್ಮ ಖಾತೆ ದೃಢೀಕರಿಸಲಾಗಿದೆ, ಆದರೆ ಸಕ್ರಿಯ ಸಿಬ್ಬಂದಿ ಅನುಮತಿ ಇಲ್ಲ. ಪ್ರವೇಶಕ್ಕಾಗಿ ಸೂಪರ್ ಅಡ್ಮಿನ್ ಸಂಪರ್ಕಿಸಿ.", recipientWhatsapp:"ಸ್ವೀಕರಿಸುವವರ WhatsApp ಸಂಖ್ಯೆ (+91)", noLoginUntilApproval:"ಮುಖ್ಯ ನಿರ್ವಾಹಕರ ಅನುಮೋದನೆಯವರೆಗೆ ಲಾಗಿನ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ನೀಡಲಾಗುವುದಿಲ್ಲ.", createKarthikaAccount:"ಕಾರ್ತಿಕಾ ಖಾತೆ ರಚಿಸಿ", deactivate:"ನಿಷ್ಕ್ರಿಯಗೊಳಿಸಿ", activate:"ಸಕ್ರಿಯಗೊಳಿಸಿ", fullNamePlaceholder:"ಪೂರ್ಣ ಹೆಸರು", batchLoading:"ಲೋಡ್ ಆಗುತ್ತಿದೆ…", ageGroupPending:"ವಯಸ್ಸಿನ ಗುಂಪು ಬಾಕಿ ಇದೆ", notAssigned:"ನಿಯೋಜಿಸಲಾಗಿಲ್ಲ", noBatchStudents:"ಬ್ಯಾಚ್ ಹಂಚಿಕೆಗೆ ಅನುಮೋದಿತ ವಿದ್ಯಾರ್ಥಿಗಳು ಲಭ್ಯವಿಲ್ಲ.", verifyBankNote:"ಅನುಮೋದಿಸುವ ಮೊದಲು ಸ್ವೀಕರಿಸುವ ಬ್ಯಾಂಕ್ / UPI ಖಾತೆಯಲ್ಲಿ ವ್ಯವಹಾರ ಪರಿಶೀಲಿಸಿ. ಪರಿಶೀಲಿಸುವವರೆಗೆ ಉಲ್ಲೇಖ ಬಾಕಿಯಿರುತ್ತದೆ.", prebooking:"ಪೂರ್ವ-ಬುಕಿಂಗ್", balance:"ಬಾಕಿ ಮೊತ್ತ", rejectPayment:"ತಿರಸ್ಕರಿಸಿ", approveEligibility:"ಅರ್ಹತೆ ಅನುಮೋದಿಸಿ", rejectEligibility:"ಅರ್ಹತೆ ತಿರಸ್ಕರಿಸಿ", mobileLabel:"ಮೊಬೈಲ್", emailLabel:"ಇಮೇಲ್", receivedLabel:"ಸ್ವೀಕರಿಸಿದ ಸಮಯ", submittedLabel:"ಸಲ್ಲಿಸಿದ ಸಮಯ", registrationLabel:"ನೋಂದಣಿ", participant:"ಭಾಗವಹಿಸುವವರು", upiReference:"UPI ಉಲ್ಲೇಖ", submitting:"ಸಲ್ಲಿಸಲಾಗುತ್ತಿದೆ…" , paymentTitle:"R2 ಮುಂಗಡ ನೋಂದಣಿ ಪಾವತಿ",totalFee:"ಒಟ್ಟು ಶುಲ್ಕ ₹1,198",paymentBreakdown:"ಮುಂಗಡ ₹399 + ನೋಂದಣಿ ಶುಲ್ಕ ₹799 · ಒಟ್ಟು ₹1,198",balanceDue:"ಹಾಲ್ ಟಿಕೆಟ್ ನೀಡುವ ಮೊದಲು ಉಳಿದ ₹799 ಪಾವತಿಸಬೇಕು.",payUsingUpi:"UPI ಆ್ಯಪ್ ಮೂಲಕ ₹399 ಪಾವತಿಸಿ ↗",utrLabel:"UPI ವ್ಯವಹಾರ ID / UTR",utrPlaceholder:"ಪಾವತಿಯ ನಂತರ ವ್ಯವಹಾರ ಉಲ್ಲೇಖ ನಮೂದಿಸಿ",submitPaymentReference:"ಪಾವತಿ ಉಲ್ಲೇಖ ಸಲ್ಲಿಸಿ",paymentNote:"ಪಾವತಿ ಪೂರ್ಣಗೊಂಡ ನಂತರ ಮಾತ್ರ ಸಲ್ಲಿಸಿ. ನಿರ್ವಾಹಕರು ಪರಿಶೀಲಿಸಿದ ನಂತರವೇ ಪಾವತಿ ದೃಢವಾಗುತ್ತದೆ.",paymentPolicy:"ಸ್ವೀಕರಿಸುವ ಖಾತೆಯಲ್ಲಿ ಮೊತ್ತ ಜಮೆಯಾಗಿದೆಯೇ ಎಂಬುದನ್ನು ಸ್ಪರ್ಧೆಯ ನಿರ್ವಾಹಕರು ಪರಿಶೀಲಿಸಿದ ನಂತರವೇ ಪಾವತಿ ದೃಢವಾಗುತ್ತದೆ; ನಿರ್ವಾಹಕರ ಪರಿಶೀಲನಾ ನಿರ್ಧಾರವೇ ಅಂತಿಮ. ಬ್ಯಾಂಕ್, UPI ಆ್ಯಪ್ ಅಥವಾ ನೆಟ್‌ವರ್ಕ್ ಸಮಸ್ಯೆಯಿಂದ ಉಂಟಾಗುವ ವಿಳಂಬ/ವಿಫಲತೆಗೆ VATTAMS ಜವಾಬ್ದಾರಿಯಲ್ಲ. ಹಾಲ್ ಟಿಕೆಟ್ ನೀಡುವ ಮೊದಲು ಉಳಿದ ₹799 ಪಾವತಿಸದಿದ್ದರೆ ₹399 ಮುಂಗಡ ಮೊತ್ತವನ್ನು ಮರುಪಾವತಿಸಲಾಗುವುದಿಲ್ಲ.",paymentSaved:"ಪಾವತಿ ಉಲ್ಲೇಖವನ್ನು ನಿರ್ವಾಹಕರ ಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.",paymentSaveFailed:"ಪಾವತಿ ಉಲ್ಲೇಖ ಉಳಿದಿದೆ ಎಂದು ದೃಢಪಡಿಸಲಾಗಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸುವ ಮೊದಲು ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.",paymentSubmitting:"ಪಾವತಿ ಸಲ್ಲಿಸಲಾಗುತ್ತಿದೆ…",paymentOpenLater:"ನೋಂದಣಿ ಪ್ರಕ್ರಿಯೆ ಪೂರ್ಣ · ಪಾವತಿ ಇನ್ನೂ ತೆರೆಯಲಾಗಿಲ್ಲ",paymentOpensMessage:"ನಿಮ್ಮ ನೋಂದಣಿ ಉಲ್ಲೇಖ ಉಳಿಸಲಾಗಿದೆ. UPI QR ಮತ್ತು ಪಾವತಿ ಲಿಂಕ್ 29 ಡಿಸೆಂಬರ್ 2026 ರಾತ್ರಿ 12:00ಕ್ಕೆ ತೆರೆಯುತ್ತದೆ.",paymentFinalStep:"ನೋಂದಣಿ ಮತ್ತು ಖಾತೆ ಹಂತಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ. ಪಾವತಿ ಕೊನೆಯ ಹಂತವಾಗಿದೆ.",scanUpi:"UPI ಮೂಲಕ ₹399 ಪಾವತಿಸಲು ಸ್ಕ್ಯಾನ್ ಮಾಡಿ" },
  ml: { adminTitle:"മത്സര അഡ്മിനിസ്ട്രേഷൻ", adminIntro:"സജീവ സ്റ്റാഫ് അനുമതിയുള്ള പരിശോധിച്ച അക്കൗണ്ടുകൾക്ക് മാത്രമേ ഈ പ്രവർത്തനങ്ങൾ ഉപയോഗിക്കാനാകൂ.", adminWorkspace:"നിയന്ത്രിത സ്റ്റാഫ് വിഭാഗം", firstSetup:"ആദ്യ അഡ്മിൻ സജ്ജീകരണം", staffLogin:"അഡ്മിൻ / സ്റ്റാഫ് ലോഗിൻ", createFirst:"ആദ്യ അഡ്മിനെ സൃഷ്ടിക്കുക", signIn:"ലോഗിൻ", signOut:"ലോഗ് ഔട്ട്", noRole:"സ്റ്റാഫ് അനുമതി നൽകിയിട്ടില്ല", accountCreator:"സ്റ്റാഫ് / പങ്കാളി അഭ്യർത്ഥന സൃഷ്ടിക്കുക", createKarthika:"കാർത്തിക · അക്കൗണ്ട് ക്രിയേറ്റർ", replaceKarthika:"കാർത്തിക അക്കൗണ്ട് മാറ്റുക", allAccounts:"എല്ലാ ഉപയോക്തൃ അക്കൗണ്ടുകളും", pendingApprovals:"തീർപ്പാക്കാത്ത അക്കൗണ്ട് അംഗീകാരങ്ങൾ", createAccount:"ഉപയോക്തൃ അക്കൗണ്ട് സൃഷ്ടിക്കുക · ഓട്ടോ വിവരങ്ങൾ", configuration:"മത്സര ക്രമീകരണം", batchAllocation:"അംഗീകരിച്ച വിദ്യാർത്ഥികൾ · ബാച്ച് അലോട്ട്മെന്റ്", enquiries:"രജിസ്ട്രേഷൻ അന്വേഷണങ്ങൾ · ലോഗിൻ സഹായം", pendingPayments:"UPI പേയ്മെന്റ് പരിശോധന", adminBrowserRoleNote:"ബ്രൗസർ റോൾ ക്രമീകരണം വഴി അനുമതി നൽകില്ല.", supabaseRequired:"Supabase ക്രമീകരണം ആവശ്യമാണ്", checkingStaff:"സുരക്ഷിത സ്റ്റാഫ് പ്രവേശനം പരിശോധിക്കുന്നു…", secretPlaceholder:"Supabase-ൽ ക്രമീകരിച്ച രഹസ്യ കോഡ്", signingIn:"ലോഗിൻ ചെയ്യുന്നു…", submitForApproval:"അഡ്മിൻ അംഗീകാരത്തിനായി സമർപ്പിക്കുക", replaceKarthikaAction:"പഴയ അക്കൗണ്ട് നീക്കി പുതിയ കാർത്തിക അക്കൗണ്ട് സൃഷ്ടിക്കുക", loading:"ലോഡ് ചെയ്യുന്നു…", userFullName:"ഉപയോക്താവിന്റെ പൂർണ്ണനാമം", reject:"നിരസിക്കുക", enquiryIntro:"ലോഗിൻ ചെയ്യുന്നതിന് മുമ്പ് പേര്, മൊബൈൽ, വയസ്സ്, ഇമെയിൽ നൽകിയവർ.", age:"പ്രായം", username:"ഉപയോക്തൃനാമം", password:"പാസ്‌വേഡ്", signedInAs:"ലോഗിൻ അക്കൗണ്ട്", noStaffRoleHelp:"നിങ്ങളുടെ അക്കൗണ്ട് പരിശോധിച്ചു, എന്നാൽ സജീവ സ്റ്റാഫ് അനുമതിയില്ല. പ്രവേശനത്തിന് സൂപ്പർ അഡ്മിനെ ബന്ധപ്പെടുക.", recipientWhatsapp:"സ്വീകർത്താവിന്റെ WhatsApp നമ്പർ (+91)", noLoginUntilApproval:"പ്രധാന അഡ്മിൻ അംഗീകരിക്കുന്നതുവരെ ലോഗിനോ പാസ്‌വേഡോ നൽകില്ല.", createKarthikaAccount:"കാർത്തിക അക്കൗണ്ട് സൃഷ്ടിക്കുക", deactivate:"നിർജ്ജീവമാക്കുക", activate:"സജീവമാക്കുക", fullNamePlaceholder:"പൂർണ്ണനാമം", batchLoading:"ലോഡ് ചെയ്യുന്നു…", ageGroupPending:"പ്രായവിഭാഗം കാത്തിരിക്കുന്നു", notAssigned:"നൽകിയിട്ടില്ല", noBatchStudents:"ബാച്ച് അനുവദിക്കാൻ അംഗീകരിച്ച വിദ്യാർത്ഥികളില്ല.", verifyBankNote:"അംഗീകരിക്കുന്നതിന് മുമ്പ് സ്വീകരിക്കുന്ന ബാങ്ക് / UPI അക്കൗണ്ടിൽ ഇടപാട് പരിശോധിക്കുക. പരിശോധിക്കുന്നതുവരെ റഫറൻസ് കാത്തിരിക്കും.", prebooking:"മുൻകൂർ ബുക്കിംഗ്", balance:"ബാക്കി തുക", rejectPayment:"നിരസിക്കുക", approveEligibility:"യോഗ്യത അംഗീകരിക്കുക", rejectEligibility:"യോഗ്യത നിരസിക്കുക", mobileLabel:"മൊബൈൽ", emailLabel:"ഇമെയിൽ", receivedLabel:"ലഭിച്ച സമയം", submittedLabel:"സമർപ്പിച്ച സമയം", registrationLabel:"രജിസ്ട്രേഷൻ", participant:"പങ്കാളി", copyPassword:"പാസ്‌വേഡ് പകർത്തുക", sendWhatsapp:"WhatsApp വഴി അയയ്ക്കുക", temporaryPassword:"താൽക്കാലിക പാസ്‌വേഡ് · ഇപ്പോൾ പകർത്തുക", newCredentials:"പുതിയ അക്കൗണ്ട് ലോഗിൻ വിവരങ്ങൾ", copyAllDetails:"എല്ലാ വിവരങ്ങളും പകർത്തുക", submitted:"സമർപ്പിച്ചു", requestInfo:"കൂടുതൽ വിവരങ്ങൾ ആവശ്യപ്പെടുക", creating:"സൃഷ്ടിക്കുന്നു…", staff:"സ്റ്റാഫ്", active:"സജീവം", inactive:"നിഷ്ക്രിയം", upiReference:"UPI റഫറൻസ്", submitting:"സമർപ്പിക്കുന്നു…" , paymentTitle:"R2 മുൻകൂർ രജിസ്ട്രേഷൻ ഫീസ്",totalFee:"ആകെ ഫീസ് ₹1,198",paymentBreakdown:"മുൻകൂർ ₹399 + രജിസ്ട്രേഷൻ ഫീസ് ₹799 · ആകെ ₹1,198",balanceDue:"ഹാൾ ടിക്കറ്റ് നൽകുന്നതിന് മുമ്പ് ബാക്കി ₹799 അടയ്ക്കണം.",payUsingUpi:"UPI ആപ്പ് വഴി ₹399 അടയ്ക്കുക ↗",utrLabel:"UPI ഇടപാട് ID / UTR",utrPlaceholder:"പണമടച്ച ശേഷം ഇടപാട് റഫറൻസ് നൽകുക",submitPaymentReference:"പേയ്മെന്റ് റഫറൻസ് സമർപ്പിക്കുക",paymentNote:"പണമടച്ചതിന് ശേഷം മാത്രം സമർപ്പിക്കുക. അഡ്മിൻ പരിശോധിച്ചാലേ പേയ്മെന്റ് സ്ഥിരീകരിക്കൂ.",paymentPolicy:"സ്വീകരിക്കുന്ന അക്കൗണ്ടിൽ തുക ലഭിച്ചിട്ടുണ്ടെന്ന് മത്സര അഡ്മിൻ പരിശോധിച്ചാൽ മാത്രമേ പേയ്മെന്റ് സ്ഥിരീകരിക്കൂ; അഡ്മിന്റെ പരിശോധനാ തീരുമാനമാണ് അന്തിമം. ബാങ്ക്, UPI ആപ്പ് അല്ലെങ്കിൽ നെറ്റ്‌വർക്ക് പ്രശ്നങ്ങൾ മൂലമുള്ള വൈകലിനോ പരാജയത്തിനോ VATTAMS ഉത്തരവാദിയല്ല. ഹാൾ ടിക്കറ്റ് നൽകുന്നതിന് മുമ്പ് ബാക്കി ₹799 അടച്ചില്ലെങ്കിൽ ₹399 മുൻകൂർ തുക തിരികെ നൽകില്ല.",paymentSaved:"പേയ്മെന്റ് റഫറൻസ് അഡ്മിൻ പരിശോധനയ്ക്ക് അയച്ചു.",paymentSaveFailed:"പേയ്മെന്റ് റഫറൻസ് സംരക്ഷിച്ചതായി സ്ഥിരീകരിച്ചിട്ടില്ല. വീണ്ടും ശ്രമിക്കുന്നതിന് മുമ്പ് നില പരിശോധിക്കുക.",paymentSubmitting:"പേയ്മെന്റ് സമർപ്പിക്കുന്നു…",paymentOpenLater:"രജിസ്ട്രേഷൻ പൂർത്തിയായി · പേയ്മെന്റ് ഇതുവരെ തുറന്നിട്ടില്ല",paymentOpensMessage:"നിങ്ങളുടെ രജിസ്ട്രേഷൻ റഫറൻസ് സംരക്ഷിച്ചു. UPI QR, പേയ്മെന്റ് ലിങ്ക് 29 ഡിസംബർ 2026 രാത്രി 12:00-ന് തുറക്കും.",paymentFinalStep:"രജിസ്ട്രേഷൻ, അക്കൗണ്ട് ഘട്ടങ്ങൾ പൂർത്തിയാക്കുക. പേയ്മെന്റാണ് അവസാന ഘട്ടം.",scanUpi:"UPI വഴി ₹399 അടയ്ക്കാൻ സ്കാൻ ചെയ്യുക" }
};

const LanguageContext = createContext<{ t: (key: string) => string; language: Language }>({ t: key => translations.en[key] ?? key, language: "en" });
const useLanguage = () => useContext(LanguageContext);

type PortalView = "overview" | "register" | "schedule" | "exam" | "account" | "guardian" | "admin" | "help";

const nav: { id: PortalView; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "register", label: "Registration" },
  { id: "schedule", label: "Competition" },
  { id: "exam", label: "Exam room" },
  { id: "account", label: "Participant sign in" },
  { id: "guardian", label: "Guardian login" },
  { id: "admin", label: "Admin / Staff sign in" },
  { id: "help", label: "Help & rules" }
];

const routePaths: Record<PortalView, string> = {
  overview: "/", register: "/registration", schedule: "/competition",
  exam: "/exam", account: "/account", guardian: "/guardian", admin: "/admin", help: "/help"
};
const routeViews = Object.fromEntries(Object.entries(routePaths).map(([view, path]) => [path, view])) as Record<string, PortalView>;

function viewFromPath(pathname: string): PortalView {
  return routeViews[pathname.replace(/\/$/, "") || "/"] ?? "overview";
}


type PortalNotification = { id:string; category:string; title:string; body:string; target_path:string; read_at:string|null; created_at:string };
function NotificationCenter() {
  const [items,setItems]=useState<PortalNotification[]>([]);
  const [open,setOpen]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [signedIn,setSignedIn]=useState(false);
  useEffect(()=>{
    if(!supabase)return;
    const {data}=supabase.auth.onAuthStateChange((_event,session)=>setSignedIn(Boolean(session?.user)));
    return ()=>data.subscription.unsubscribe();
  },[]);
  const refresh=async()=>{
    if(!supabase||!signedIn)return;
    setBusy(true);setError("");
    const {data,error:invokeError}=await supabase.functions.invoke("abacus-notifications",{body:{action:"list"}});
    if(invokeError||data?.error)setError(invokeError?.message||data.error);
    else setItems(Array.isArray(data?.notifications)?data.notifications:[]);
    setBusy(false);
  };
  useEffect(()=>{if(signedIn)void refresh();else setItems([]);},[signedIn]);
  const unread=items.filter(item=>!item.read_at).length;
  const enablePush=async()=>{
    setError("");
    if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window)){setError("This browser does not support push notifications.");return;}
    const publicKey=(import.meta.env.VITE_ABACUS_VAPID_PUBLIC_KEY as string|undefined)?.trim();
    if(!publicKey){setError("Push setup pending: VAPID public key is not configured yet.");return;}
    try{
      const permission=await Notification.requestPermission();
      if(permission!=="granted"){setError("Allow notifications in your browser settings to continue.");return;}
      const normalized=publicKey.replace(/-/g,"+").replace(/_/g,"/");
      const raw=atob(normalized+"=".repeat((4-normalized.length%4)%4));
      const applicationServerKey=Uint8Array.from(raw,c=>c.charCodeAt(0));
      const registration=await navigator.serviceWorker.ready;
      const subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey});
      const {data,error:invokeError}=await supabase!.functions.invoke("abacus-notifications",{body:{action:"save_subscription",subscription:subscription.toJSON()}});
      if(invokeError||data?.error)throw new Error(invokeError?.message||data.error);
      setError("Push notifications enabled on this device.");
    }catch(e){setError(e instanceof Error?e.message:"Unable to enable notifications.");}
  };
  const markRead=async(item:PortalNotification)=>{
    if(!supabase)return;
    const {error:invokeError}=await supabase.functions.invoke("abacus-notifications",{body:{action:"mark_read",ids:[item.id]}});
    if(invokeError){setError(invokeError.message);return;}
    setItems(current=>current.map(entry=>entry.id===item.id?{...entry,read_at:new Date().toISOString()}:entry));
    if(item.target_path)window.location.href=item.target_path;
  };
  if(!signedIn)return null;
  return <div className="notification-center">
    <button type="button" className="notification-trigger" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={()=>{setOpen(v=>!v);if(!open)void refresh();}}>
      <span aria-hidden="true">♢</span><small>Alerts</small>{unread>0&&<b>{unread>99?"99+":unread}</b>}
    </button>
    {open&&<section className="notification-popover" aria-label="Notification centre">
      <div className="notification-head"><strong>Notifications</strong><div className="notification-actions"><button type="button" onClick={()=>void enablePush()}>Enable alerts</button><button type="button" onClick={()=>void refresh()} disabled={busy}>Refresh</button></div></div>
      {error&&<p className="form-error">{error}</p>}
      {busy&&<p>Loading notifications…</p>}
      {!busy&&items.length===0&&!error&&<p className="form-note">No notifications yet.</p>}
      <div className="notification-list">{items.map(item=><button type="button" key={item.id} className={item.read_at?"notification-item":"notification-item unread"} onClick={()=>void markRead(item)}>
        <strong>{item.title}</strong><span>{item.body}</span><small>{new Date(item.created_at).toLocaleString()}</small>
      </button>)}</div>
    </section>}
  </div>;
}


type RouteChromeProps = {
  view: PortalView;
  t: (key: string) => string;
  language: Language;
  changeLanguage?: (next: Language) => void;
};

function HeaderBrand({ t }: { t: (key: string) => string }) {
  return <a className="brand" href="/" onClick={event => { event.preventDefault(); window.dispatchEvent(new CustomEvent("abacus:navigate", { detail: "overview" })); }} aria-label={t("homeAria")}>
    <span className="brand-mark">V</span><span><strong>VATTAMS</strong><small>{t("brand")}</small></span>
  </a>;
}

const portalLoginLabels: Record<Language, Record<string, string>> = {
  en: { portalParticipantLogin: "Participant Login", portalGuardianLogin: "Guardian Login", portalAdminLogin: "Admin Login", portalStaffLogin: "Staff Login" },
  ta: { portalParticipantLogin: "பங்கேற்பாளர் உள்நுழைவு", portalGuardianLogin: "பெற்றோர் உள்நுழைவு", portalAdminLogin: "நிர்வாகி உள்நுழைவு", portalStaffLogin: "பணியாளர் உள்நுழைவு" },
  hi: { portalParticipantLogin: "प्रतिभागी लॉगिन", portalGuardianLogin: "अभिभावक लॉगिन", portalAdminLogin: "एडमिन लॉगिन", portalStaffLogin: "स्टाफ लॉगिन" },
  te: { portalParticipantLogin: "పాల్గొనేవారి లాగిన్", portalGuardianLogin: "సంరక్షకుల లాగిన్", portalAdminLogin: "అడ్మిన్ లాగిన్", portalStaffLogin: "సిబ్బంది లాగిన్" },
  kn: { portalParticipantLogin: "ಸ್ಪರ್ಧಿ ಲಾಗಿನ್", portalGuardianLogin: "ಪೋಷಕರ ಲಾಗಿನ್", portalAdminLogin: "ಅಡ್ಮಿನ್ ಲಾಗಿನ್", portalStaffLogin: "ಸಿಬ್ಬಂದಿ ಲಾಗಿನ್" },
  ml: { portalParticipantLogin: "പങ്കാളി ലോഗിൻ", portalGuardianLogin: "രക്ഷിതാവ് ലോഗിൻ", portalAdminLogin: "അഡ്മിൻ ലോഗിൻ", portalStaffLogin: "സ്റ്റാഫ് ലോഗിൻ" }
};

function HeaderTools({ view, t, language, changeLanguage }: RouteChromeProps & { changeLanguage: (next: Language) => void }) {
  return <div className="topbar-tools">
    <label className="language-picker"><span>{t("languageLabel")}</span><select aria-label="Select language" value={language} onChange={event => changeLanguage(event.target.value as Language)}>
      <option value="en">English</option><option value="ta">தமிழ்</option><option value="hi">हिन्दी</option><option value="te">తెలుగు</option><option value="kn">ಕನ್ನಡ</option><option value="ml">മലയാളം</option>
    </select></label>
    {view !== "exam" && view !== "admin" && <span className="online-pill"><i /> {t("online")}</span>}
    {view !== "exam" && <nav className="login-shortcuts" aria-label="Login portals">
      {([["account",t("portalParticipantLogin")],["guardian",t("portalGuardianLogin")],["admin",t("portalAdminLogin")],["admin",t("portalStaffLogin")]] as const).map(([id,label], index) =>
        <a key={id + "-" + index} href={routePaths[id]} aria-current={view === id ? "page" : undefined} onClick={event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault(); window.dispatchEvent(new CustomEvent("abacus:navigate", { detail: id }));
        }}>{label}</a>)}
    </nav>}
    {(view === "account" || view === "guardian") && <NotificationCenter />}
  </div>;
}

const headerCopy: Record<PortalView, { kicker: string; title: string }> = {
  overview: { kicker: "OFFICIAL COMPETITION", title: "International Abacus Competition 2027" },
  register: { kicker: "REGISTRATION DESK", title: "Create your competition entry" },
  schedule: { kicker: "EVENT INFORMATION", title: "Competition format & schedule" },
  help: { kicker: "PARTICIPANT SUPPORT", title: "Help centre & competition rules" },
  exam: { kicker: "SECURE EXAMINATION", title: "Student examination room" },
  account: { kicker: "PARTICIPANT PORTAL", title: "Participant sign in" },
  guardian: { kicker: "GUARDIAN PORTAL", title: "Guardian access" },
  admin: { kicker: "ADMINISTRATION", title: "Staff control centre" }
};

function OverviewHeader(props: RouteChromeProps & { changeLanguage: (next: Language) => void }) {
  return <header className="page-header page-header-overview route-header route-header-overview"><HeaderBrand t={props.t} />
    <div className="page-header-context"><span className="page-header-kicker">{headerCopy.overview.kicker}</span><strong>{headerCopy.overview.title}</strong></div>
    <HeaderTools {...props} /></header>;
}
function RegistrationHeader(props: RouteChromeProps & { changeLanguage: (next: Language) => void }) {
  return <header className="page-header page-header-register route-header route-header-registration"><HeaderBrand t={props.t} />
    <div className="page-header-context"><span className="page-header-kicker">{headerCopy.register.kicker}</span><strong>{headerCopy.register.title}</strong></div>
    <HeaderTools {...props} /></header>;
}
function CompetitionHeader(props: RouteChromeProps & { changeLanguage: (next: Language) => void }) {
  return <header className="page-header page-header-schedule route-header route-header-competition"><HeaderBrand t={props.t} />
    <div className="page-header-context"><span className="page-header-kicker">{headerCopy.schedule.kicker}</span><strong>{headerCopy.schedule.title}</strong></div>
    <HeaderTools {...props} /></header>;
}
function HelpHeader(props: RouteChromeProps & { changeLanguage: (next: Language) => void }) {
  return <header className="page-header page-header-help route-header route-header-help"><HeaderBrand t={props.t} />
    <div className="page-header-context"><span className="page-header-kicker">{headerCopy.help.kicker}</span><strong>{headerCopy.help.title}</strong></div>
    <HeaderTools {...props} /></header>;
}
function ExamHeader(props: RouteChromeProps & { changeLanguage: (next: Language) => void }) {
  return <header className="page-header page-header-exam route-header route-header-exam"><HeaderBrand t={props.t} />
    <div className="page-header-context"><span className="page-header-kicker">{headerCopy.exam.kicker}</span><strong>{headerCopy.exam.title}</strong></div>
    <HeaderTools {...props} /></header>;
}
function ParticipantHeader(props: RouteChromeProps & { changeLanguage: (next: Language) => void }) {
  return <header className="page-header page-header-account route-header route-header-participant"><HeaderBrand t={props.t} />
    <div className="page-header-context"><span className="page-header-kicker">{headerCopy.account.kicker}</span><strong>{headerCopy.account.title}</strong></div>
    <HeaderTools {...props} /></header>;
}
function GuardianHeader(props: RouteChromeProps & { changeLanguage: (next: Language) => void }) {
  return <header className="page-header page-header-guardian route-header route-header-guardian"><HeaderBrand t={props.t} />
    <div className="page-header-context"><span className="page-header-kicker">{headerCopy.guardian.kicker}</span><strong>{headerCopy.guardian.title}</strong></div>
    <HeaderTools {...props} /></header>;
}
function AdminHeader(props: RouteChromeProps & { changeLanguage: (next: Language) => void }) {
  return <header className="page-header page-header-admin route-header route-header-admin"><HeaderBrand t={props.t} />
    <div className="page-header-context"><span className="page-header-kicker">{headerCopy.admin.kicker}</span><strong>{headerCopy.admin.title}</strong></div>
    <HeaderTools {...props} /></header>;
}

function RouteHeader(props: RouteChromeProps & { changeLanguage: (next: Language) => void }) {
  switch (props.view) {
    case "overview": return <OverviewHeader {...props} />;
    case "register": return <RegistrationHeader {...props} />;
    case "schedule": return <CompetitionHeader {...props} />;
    case "help": return <HelpHeader {...props} />;
    case "exam": return <ExamHeader {...props} />;
    case "account": return <ParticipantHeader {...props} />;
    case "guardian": return <GuardianHeader {...props} />;
    case "admin": return <AdminHeader {...props} />;
  }
}

function OverviewFooter({ t }: { t: (key: string) => string }) { return <footer className="page-footer page-footer-overview route-footer route-footer-overview"><span>© {new Date().getFullYear()} VATTAMS International Abacus Competition</span><span>{t("homeFooter")}</span></footer>; }
function RegistrationFooter() { return <footer className="page-footer page-footer-register route-footer route-footer-registration"><span>© {new Date().getFullYear()} VATTAMS · Registration</span><span>Secure guardian-led registration and payment verification</span></footer>; }
function CompetitionFooter() { return <footer className="page-footer page-footer-schedule route-footer route-footer-competition"><span>© {new Date().getFullYear()} VATTAMS International Abacus Competition</span><span>Competition information · All session times use IST</span></footer>; }
function HelpFooter() { return <footer className="page-footer page-footer-help route-footer route-footer-help"><span>© {new Date().getFullYear()} VATTAMS · Participant Support</span><span>Official guidance and competition rules</span></footer>; }
function ExamFooter() { return <footer className="page-footer page-footer-exam route-footer route-footer-exam"><span>VATTAMS · Secure examination</span><span>Do not refresh during an active attempt</span></footer>; }
function ParticipantFooter() { return <footer className="page-footer page-footer-account route-footer route-footer-participant"><span>© {new Date().getFullYear()} VATTAMS · Participant Portal</span><span>Participant account security</span></footer>; }
function GuardianFooter() { return <footer className="page-footer page-footer-guardian route-footer route-footer-guardian"><span>© {new Date().getFullYear()} VATTAMS · Guardian Portal</span><span>Guardian support & participant welfare</span></footer>; }
function AdminFooter() { return <footer className="page-footer page-footer-admin route-footer route-footer-admin"><span>VATTAMS · Administration</span><span>Private administration workspace · Authorised staff only</span></footer>; }

function RouteFooter({ view, t }: { view: PortalView; t: (key: string) => string }) {
  switch (view) {
    case "overview": return <OverviewFooter t={t} />;
    case "register": return <RegistrationFooter />;
    case "schedule": return <CompetitionFooter />;
    case "help": return <HelpFooter />;
    case "exam": return <ExamFooter />;
    case "account": return <ParticipantFooter />;
    case "guardian": return <GuardianFooter />;
    case "admin": return <AdminFooter />;
  }
}

function App() {
  const [view, setView] = useState<PortalView>(() => viewFromPath(window.location.pathname));
  const [language, setLanguage] = useState<Language>(() => { const saved = window.localStorage.getItem("vattams-abacus-language"); return saved === "ta" || saved === "hi" || saved === "te" || saved === "kn" || saved === "ml" ? saved : "en"; });
  const t = (key: string) => portalLoginLabels[language]?.[key] ?? adminTranslations[language]?.[key] ?? extraTranslations[language]?.[key] ?? registrationTranslations[language]?.[key] ?? translations[language][key] ?? translations.en[key] ?? key;
  function changeLanguage(next: Language) { setLanguage(next); window.localStorage.setItem("vattams-abacus-language", next); }
  function navigateTo(next: PortalView) {
    setView(next);
    const target = routePaths[next];
    if (window.location.pathname !== target) window.history.pushState({}, "", target);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  useEffect(() => {
    const handleNavigate = (event: Event) => navigateTo((event as CustomEvent<PortalView>).detail);
    const handlePopState = () => setView(viewFromPath(window.location.pathname));
    window.addEventListener("abacus:navigate", handleNavigate);
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("abacus:navigate", handleNavigate);
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    try {
      const getId = (key: string, session: boolean) => {
        const store = session ? window.sessionStorage : window.localStorage;
        let value = store.getItem(key);
        if (!value) { value = window.crypto.randomUUID(); store.setItem(key, value); }
        return value;
      };
      const visitorKey = getId("vattams_abacus_visitor_v1", false);
      const sessionKey = getId("vattams_abacus_session_v1", true);
      const path = routePaths[view];
      if (path && !["/admin", "/exam", "/guardian", "/account"].includes(path)) {
        const referrerHost = document.referrer ? new URL(document.referrer).hostname : "";
        void supabase.functions.invoke("abacus-admin-insights", { body: { action: "track_visit", visitor_key: visitorKey, session_key: sessionKey, page_path: path, referrer_host: referrerHost } });
      }
    } catch { /* Analytics must never interrupt portal navigation. */ }
  }, [view]);

  useEffect(() => {
    const seoByView: Record<PortalView, { title: string; description: string; indexable: boolean }> = {
      overview: { title: "VATTAMS International Abacus Competition 2027 | Online Soroban Championship", description: "Explore the VATTAMS International Abacus Competition 2027: India-only participation, eligibility, competition format, registration and official updates.", indexable: true },
      register: { title: "Registration | VATTAMS International Abacus Competition 2027", description: "Review eligibility, registration steps, guardian consent, batch preferences and payment verification for the VATTAMS International Abacus Competition 2027.", indexable: true },
      schedule: { title: "Competition Details & Schedule | VATTAMS Abacus 2027", description: "View competition rules, age groups, six IST batches and event details for the VATTAMS International Abacus Competition 2027.", indexable: true },
      help: { title: "Help & Rules | VATTAMS International Abacus Competition", description: "Find participant guidance, account support, competition rules and payment verification information for the VATTAMS Abacus Competition.", indexable: true },
      exam: { title: "Exam Room | VATTAMS International Abacus Competition", description: "Secure participant exam room for the VATTAMS International Abacus Competition.", indexable: false },
      guardian: { title: "Guardian Login | VATTAMS Abacus Competition", description: "Guardian consent and payment dashboard.", indexable: false },
      account: { title: "Participant Sign In | VATTAMS Abacus Competition", description: "Participant account access for the VATTAMS International Abacus Competition.", indexable: false },
      admin: { title: "Admin & Staff Sign In | VATTAMS Abacus Competition", description: "Restricted administration access for the VATTAMS International Abacus Competition.", indexable: false }
    };
    const current = seoByView[view];
    const canonical = `https://abacus.vattams.net${routePaths[view]}`;
    document.title = current.title;
    const setMeta = (selector: string, attribute: string, value: string) => {
      let element = document.head.querySelector<HTMLMetaElement>(selector);
      if (!element) {
        element = document.createElement("meta");
        const [key, name] = selector.match(/\[(name|property)="([^"]+)"\]/)?.slice(1) ?? [];
        if (key && name) element.setAttribute(key, name);
        document.head.appendChild(element);
      }
      element.setAttribute(attribute, value);
    };
    setMeta('meta[name="description"]', "content", current.description);
    setMeta('meta[name="robots"]', "content", current.indexable ? "index, follow, max-image-preview:large" : "noindex, nofollow");
    setMeta('meta[property="og:title"]', "content", current.title);
    setMeta('meta[property="og:description"]', "content", current.description);
    setMeta('meta[property="og:url"]', "content", canonical);
    setMeta('meta[name="twitter:title"]', "content", current.title);
    setMeta('meta[name="twitter:description"]', "content", current.description);
    let canonicalLink = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) { canonicalLink = document.createElement("link"); canonicalLink.rel = "canonical"; document.head.appendChild(canonicalLink); }
    canonicalLink.href = canonical;
  }, [view]);

  if (window.location.pathname.replace(/\/$/, "") === "/verify-certificate") return <VerifyCertificatePage />;

  return (
    <LanguageContext.Provider value={{ t, language }}>
    <main className={`shell page-shell page-${view}`}>
      <RouteHeader view={view} t={t} language={language} changeLanguage={changeLanguage} />

      {view === "overview" && <section className="hero hero-premium">
        <div className="hero-copy">
          <div className="hero-kicker"><span className="kicker-dot" /> {t("homeHeroKicker")}</div>
          <p className="eyebrow">{t("homeEyebrow")}</p>
          <h1>{t("headline1")}<br /><em>{t("headline2")}</em></h1>
          <p className="intro">{t("intro")}</p>
          <div className="hero-actions">
            <button className="primary" onClick={() => navigateTo("register")}>{t("explore")} <span>→</span></button>
            <button className="secondary" onClick={() => navigateTo("schedule")}>{t("how")}</button>
          </div>
          <div className="hero-proof">
            <span><b>01 + 04</b><small>{t("homeProofSoroban")}</small></span>
            <span><b>ONLINE</b><small>{t("homeProofOnline")}</small></span>
            <span><b>SECURE</b><small>{t("homeProofSecure")}</small></span>
          </div>
        </div>
        <div className="hero-visual championship-visual">
          <div className="visual-glow" />
          <div className="visual-topline"><span>{t("homeMethod")}</span><span className="live-indicator"><i /> {t("homePortal")}</span></div>
          <div className="hero-art championship-photo-wrap">
            <img className="championship-photo" src="/1798527089270.png" alt="VATTAMS Abacus Championship children celebrating with abacus beads, trophies and their happy parents" loading="eager" fetchPriority="high" />
          </div>
        </div>
      </section>}

      {["overview","register","schedule","help"].includes(view) && <nav className={`page-navigation public-navigation public-navigation-${view}`} aria-label="Competition pages">
        {nav.filter(item => ["overview","register","schedule","help"].includes(item.id)).map(item => <a key={item.id} href={routePaths[item.id]} className={view === item.id ? "active" : ""} aria-current={view === item.id ? "page" : undefined} onClick={event => { event.preventDefault(); navigateTo(item.id); }}>{t(item.id)}</a>)}
      </nav>}
      {view === "account" && <nav className="page-navigation participant-navigation" aria-label="Participant account links"><span>PARTICIPANT ACCESS</span><a className="active" href={routePaths.account}>Sign in</a><a href={routePaths.register} onClick={event=>{event.preventDefault();navigateTo("register");}}>New registration</a></nav>}
      {view === "guardian" && <nav className="page-navigation guardian-navigation" aria-label="Guardian account links"><span>GUARDIAN ACCESS</span><a className="active" href={routePaths.guardian}>Guardian sign in</a><a href={routePaths.help} onClick={event=>{event.preventDefault();navigateTo("help");}}>Need help?</a></nav>}
      {view === "admin" && <div className="page-navigation admin-navigation"><span>RESTRICTED WORKSPACE</span><span>Authorised staff only</span></div>}
      {view === "exam" && <div className="page-navigation exam-navigation"><span>FOCUS MODE · SECURE SESSION</span><button type="button" onClick={()=>navigateTo("account")}>Participant portal</button></div>}

      <section className={`content route-content route-content-${view}`} aria-label={`${view} page content`}>
        {view === "overview" && <Overview onRegister={() => navigateTo("register")} />}
        {view === "register" && <RegisterInfo />}
        {view === "schedule" && <CompetitionInfo />}
        {view === "exam" && <StudentExamRoom />}
        {view === "account" && <AccountAccess />}
        {view === "guardian" && <AccountAccess guardianOnly />}
        {view === "admin" && <AdminConsole />}
        {view === "help" && <HelpInfo />}
      </section>

      <RouteFooter view={view} t={t} />
    </main>
    </LanguageContext.Provider>
  );
}

function VerifyCertificatePage() {
  const [certificateId, setCertificateId] = useState(() => new URLSearchParams(window.location.search).get("id") ?? "");
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function verify(event?: React.FormEvent) {
    event?.preventDefault();
    const id = certificateId.trim();
    if (!id) { setError("Enter a certificate ID or open the QR verification link."); return; }
    setBusy(true); setError(""); setResult(null);
    try {
      const response = await fetch("https://barghfaltgyopknnxmsv.supabase.co/functions/v1/abacus-certificate-verify?id=" + encodeURIComponent(id), { method: "GET", headers: { "Accept": "application/json" } });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload?.error === "string" ? payload.error : "Verification service is temporarily unavailable.");
      setResult(payload && typeof payload === "object" ? payload : {});
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to verify this certificate. Please try again."); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    document.title = "Verify Certificate | VATTAMS International Abacus Competition 2027";
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) { meta = document.createElement("meta"); meta.name = "description"; document.head.appendChild(meta); }
    meta.content = "Verify the authenticity and current status of a VATTAMS International Abacus Competition 2027 certificate.";
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const createdRobots = !robots;
    if (!robots) { robots = document.createElement("meta"); robots.name = "robots"; document.head.appendChild(robots); }
    const previousRobots = robots.content;
    robots.content = "noindex, nofollow, noarchive";
    const id = new URLSearchParams(window.location.search).get("id");
    if (id) void verify();
    return () => {
      if (!robots) return;
      if (createdRobots) robots.remove();
      else robots.content = previousRobots;
    };
  }, []);
  const value = (key: string) => typeof result?.[key] === "string" || typeof result?.[key] === "number" ? String(result[key]) : "";
  const valid = result?.valid === true;
  const revoked = result?.revoked === true || result?.status === "revoked";
  return <main className="shell page-shell">
    <header className="route-header"><a className="brand" href="/">VATTAMS <span>INTERNATIONAL ABACUS COMPETITION</span></a><span className="status-tag">OFFICIAL VERIFICATION</span></header>
    <section className="content"><div className="panel help-page">
      <p className="eyebrow">CERTIFICATE AUTHENTICITY CHECK · 2027</p><h1>Verify certificate</h1>
      <p>Enter the certificate ID or scan the QR code printed on an official VATTAMS certificate.</p>
      <form className="auth-form" onSubmit={verify}>
        <label htmlFor="certificate-id">Certificate ID</label>
        <input id="certificate-id" value={certificateId} onChange={e => setCertificateId(e.target.value)} placeholder="VATTAMS-ABC-2027-…" autoComplete="off" />
        <button className="primary" type="submit" disabled={busy}>{busy ? "Checking…" : "Verify certificate"}</button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
      {result && <section className="notice" aria-live="polite">
        <strong>{valid && !revoked ? "Certificate verified" : revoked ? "Certificate revoked" : "Certificate not verified"}</strong>
        <p>{value("error") || (valid && !revoked ? "This certificate is recorded as valid in the VATTAMS verification service." : revoked ? "This certificate has been revoked. It is not valid." : "No valid certificate record was confirmed for this ID.")}</p>
        {valid && !revoked && <dl className="certificate-details">
          {value("certificate_number") && <><dt>Certificate number</dt><dd>{value("certificate_number")}</dd></>}
          {value("participant_name") && <><dt>Participant</dt><dd>{value("participant_name")}</dd></>}
          {value("competition") && <><dt>Competition</dt><dd>{value("competition")}</dd></>}
          {value("age_group") && <><dt>Age group</dt><dd>{value("age_group")}</dd></>}
          {value("rank") && <><dt>Rank</dt><dd>{value("rank")}</dd></>}
          {value("issued_at") && <><dt>Issue date</dt><dd>{new Date(value("issued_at")).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}</dd></>}
        </dl>}
      </section>}
      <p className="form-note">Only certificate authenticity and approved public certificate details are displayed. Personal contact details and registration records are never shown here.</p>
      <a href="/">Return to VATTAMS competition portal</a>
    </div></section>
  </main>;
}

function PaidPracticeRegistrationForm() {
  const [student,setStudent]=useState("");const [guardian,setGuardian]=useState("");const [email,setEmail]=useState("");const [phone,setPhone]=useState("");const [level,setLevel]=useState("56fac3dd-ed53-46cf-b3cb-551902476d0b");const [utr,setUtr]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [success,setSuccess]=useState("");
  const upi="upi://pay?pa=venkatesan04051985-5@oksbi&pn=VATTAMS&am=299&cu=INR&tn=Paid%20Practice%2030%20days";
  async function submit(event:React.FormEvent<HTMLFormElement>){event.preventDefault();if(!supabase)return;setBusy(true);setError("");setSuccess("");
    try{const {data,error:invokeError}=await supabase.functions.invoke("paid-practice-registration",{body:{action:"register",student_name:student,guardian_name:guardian,email,phone,age_group_id:level,utr_reference:utr}});
      if(invokeError||data?.error)throw new Error(data?.error??invokeError?.message??"Registration failed");
      setSuccess("Registration submitted. Admin will verify your ₹299 payment and create the student login. Please keep your UTR safe.");setStudent("");setGuardian("");setEmail("");setPhone("");setUtr("");
    }catch(e){setError(e instanceof Error?e.message:"Unable to submit registration.");}finally{setBusy(false);}
  }
  return <section className="info-card" style={{marginTop:18}}><h3>Register for Paid Practice</h3><p>₹299 · 30 days access. Pay first, then submit your UPI transaction ID. Admin verification is required before account creation.</p>
    <a className="primary" href={upi}>Pay ₹299 with UPI →</a>
    <p className="form-note">UPI ID: <strong>venkatesan04051985-5@oksbi</strong></p>
    <form className="auth-form" onSubmit={submit}>
      <label htmlFor="pp-student">Student name</label><input id="pp-student" required minLength={2} maxLength={120} value={student} onChange={e=>setStudent(e.target.value)} />
      <label htmlFor="pp-parent">Parent / Guardian name</label><input id="pp-parent" required minLength={2} maxLength={120} value={guardian} onChange={e=>setGuardian(e.target.value)} />
      <label htmlFor="pp-email">Parent email</label><input id="pp-email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} />
      <label htmlFor="pp-phone">Mobile number</label><input id="pp-phone" type="tel" required minLength={10} maxLength={18} value={phone} onChange={e=>setPhone(e.target.value)} />
      <label htmlFor="pp-level">Practice level / Age group</label><select id="pp-level" value={level} onChange={e=>setLevel(e.target.value)}><option value="56fac3dd-ed53-46cf-b3cb-551902476d0b">Up to age 8</option><option value="7b1794e5-0219-491f-ab3f-735622285cd3">Ages 9–12</option><option value="1173070f-8d56-417f-8350-110787c30f5c">Ages 13–15</option><option value="ca8e88c0-c459-4316-894a-e7b03fe6fb85">Ages 16+</option></select>
      <label htmlFor="pp-utr">UPI transaction ID / UTR</label><input id="pp-utr" required minLength={6} maxLength={80} value={utr} onChange={e=>setUtr(e.target.value.trim())} placeholder="Enter payment reference" />
      <button className="primary" type="submit" disabled={busy}>{busy?"Submitting…":"Submit Paid Practice registration"}</button>
    </form>
    {success&&<p role="status" className="form-success">{success}</p>}{error&&<p role="alert" className="form-error">{error}</p>}
  </section>;
}

function Overview({ onRegister }: { onRegister: () => void }) {
  const { t } = useLanguage();
  return <>
    <section className="info-card" style={{marginBottom:24}} aria-label="Paid Practice Only">
      <span className="card-number">PAID PRACTICE ONLY</span>
      <h2>Abacus Practice · ₹299 / 30 days</h2>
      <p>For students who want practice without entering the championship. Separate student account and age-group level required.</p>
      <p><strong>Daily Practice + Single Practice</strong> · 160 questions per session · 30 minutes · vertical questions · maximum 5 sessions per day across both modes.</p>
      <PaidPracticeRegistrationForm />
      <a className="primary" href="/account">Already have an account? Student Sign in →</a>
    </section>
    <section className="home-showcase" aria-label="VATTAMS championship moments">
      <div className="home-showcase-heading">
        <div><p className="eyebrow">LEARN · COMPETE · CELEBRATE</p><h2>Big dreams begin with little beads.</h2></div>
        <p>Every bead moved is a new skill. Every challenge is a chance to shine.</p>
      </div>
      <div className="home-photo-grid">
        <article className="home-photo-card home-photo-learning">
          <img src="/1798528743121.png" alt="Young child learning with a colourful abacus in a bright classroom" loading="lazy" onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = "/1798527089270.png"; }} />
          <div><span>01 · DISCOVER</span><h3>Little hands. Brilliant minds.</h3></div>
        </article>
        <article className="home-photo-card home-photo-winners">
          <img src="/1798529279724.png" alt="Children lifting a golden trophy together" loading="lazy" onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = "/1798527089270.png"; }} />
          <div><span>02 · ACHIEVE</span><h3>Celebrate every victory.</h3></div>
        </article>
        <article className="home-photo-card home-photo-practice">
          <img src="/1798529569251.png" alt="Young girl practising with colourful abacus beads" loading="lazy" onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = "/1798527089270.png"; }} />
          <div><span>03 · PRACTISE</span><h3>Make learning joyful.</h3></div>
        </article>
        <article className="home-photo-card home-photo-celebrate">
          <img src="/1798529862811.png" alt="Two happy children celebrating on a winners podium" loading="lazy" onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = "/1798527089270.png"; }} />
          <div><span>04 · SHINE</span><h3>Every child can shine.</h3></div>
        </article>
        <article className="home-photo-card home-photo-vattams">
          <img src="/1798527089270.png" alt="VATTAMS Abacus Championship family celebrating a child’s achievement" loading="lazy" />
          <div><span>05 · BELONG</span><h3>A proud moment for every family.</h3></div>
        </article>
      </div>    </section>
    <div className="section-heading"><div><p className="eyebrow">{t("homeJourney")}</p><h2>{t("homeTitle")}</h2></div><span className="status-tag">{t("homeStatus")}</span></div>
    <div className="cards">
      <article className="info-card"><span className="card-number">01</span><h3>{t("homeRegister")}</h3><p>{t("homeRegisterText")}</p></article>
      <article className="info-card"><span className="card-number">02</span><h3>{t("homeVerify")}</h3><p>{t("homeVerifyText")}</p></article>
      <article className="info-card"><span className="card-number">03</span><h3>{t("homeChallenge")}</h3><p>{t("homeChallengeText")}</p></article>
      <article className="info-card"><span className="card-number">04</span><h3>{t("homeResults")}</h3><p>{t("homeResultsText")}</p></article>
    </div>
    <div className="notice"><strong>{t("homeIntegrity")}</strong><p>{t("homeIntegrityText")}</p><button onClick={onRegister}>{t("homeRegistrationInfo")} →</button></div>

    <section className="seo-content" aria-labelledby="india-abacus-heading">
      <div className="seo-content-heading">
        <p className="eyebrow">VATTAMS · INDIA</p>
        <h2 id="india-abacus-heading">Online Abacus Competition in India – 2027</h2>
        <p>VATTAMS International Abacus Competition is an online Soroban and mental arithmetic event for eligible students in India. The portal brings registration, guardian consent, payment verification, participant access and competition information together in one place.</p>
      </div>
      <div className="seo-content-grid">
        <article>
          <h3>How the competition works</h3>
          <p>A guardian begins the registration request and completes the consent process. The guardian then submits the pre-booking payment for verification. A participant account and batch are created only after the required checks are completed. Students use their own participant login for the competition journey.</p>
        </article>
        <article>
          <h3>Online Soroban learning challenge</h3>
          <p>Soroban is a structured abacus method that uses beads and place value to represent numbers. The competition portal provides an online exam experience and official participant updates. Please review the published eligibility requirements and instructions before registering.</p>
        </article>
        <article>
          <h3>Guardian-led registration and payments</h3>
          <p>Guardian consent and payment are handled through the guardian account. The total competition fee is ₹1,198. Guardian consent, payment verification and eligibility checks are completed through the official portal.</p>
        </article>
      </div>
      <div className="seo-faq">
        <h3>Frequently asked questions</h3>
        <details><summary>Who can participate?</summary><p>Participation is currently limited to eligible students in India. Guardian consent and administrator eligibility approval are required.</p></details>
        <details><summary>Is the competition online?</summary><p>Yes. The competition is conducted online through the VATTAMS portal. Participants should use their own login to access the exam when it is made available.</p></details>
        <details><summary>Who completes registration and payment?</summary><p>The guardian completes consent and payment. The participant receives a separate account after the required payment verification and registration checks.</p></details>
        <details><summary>When is the competition scheduled?</summary><p>The 2027 competition is scheduled for 14 February 2027. Check the Competition Details page and your assigned batch for the applicable Indian Standard Time session.</p></details>
      </div>
      <div className="seo-content-footer">
        <span>இந்திய மாணவர்களுக்கான ஆன்லைன் அபாகஸ் போட்டி · Guardian consent அவசியம்.</span>
        <button className="secondary" onClick={onRegister}>Registration details <span aria-hidden="true">→</span></button>
      </div>
    </section>
  </>;
}

function RegisterInfo() {
  const { t } = useLanguage();
  const [competitionSlug, setCompetitionSlug] = useState("vattams-abacus-championship-r2");
  const [guardianFullName, setGuardianFullName] = useState("");
  const [guardianEmail, setGuardianEmail] = useState("");
  const [guardianWhatsappPhone, setGuardianWhatsappPhone] = useState("");
  const [intentId, setIntentId] = useState("");
  const [guardianToken, setGuardianToken] = useState("");
  const [guardianLink, setGuardianLink] = useState("");
  const [guardianCredentialsLink, setGuardianCredentialsLink] = useState("");
  const [guardianCompleted, setGuardianCompleted] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [dob, setDob] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const paymentOpensAt = "2026-12-29T00:00:00+05:30";
  const [paymentClock, setPaymentClock] = useState(Date.now());

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("guardian_token") ?? "";
    if (/^[a-f0-9]{64}$/i.test(token)) setGuardianToken(token);
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => setPaymentClock(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  async function submitIntent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (guardianFullName.trim().length < 2) { setError(`${t("guardianFullNameLabel")}: ${t("enterName")}`); return; }
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-registration-intent", {
        body: {
          competition_slug: competitionSlug.trim(),
          guardian_full_name: guardianFullName.trim(),
          guardian_email: guardianEmail.trim().toLowerCase(),
          guardian_whatsapp_phone: guardianWhatsappPhone.replace(/\D/g, "")
        }
      });
      if (invokeError || data?.error) {
        let backendMessage = typeof data?.error === "string" ? data.error : "";
        const errorContext = invokeError && typeof invokeError === "object" && "context" in invokeError
          ? (invokeError as { context?: unknown }).context : null;
        if (!backendMessage && errorContext instanceof Response) {
          try {
            const payload = await errorContext.clone().json() as { error?: unknown };
            if (typeof payload.error === "string") backendMessage = payload.error;
          } catch { /* use the SDK message */ }
        }
        setError(backendMessage || invokeError?.message || t("requestFailed"));
      } else if (!data?.intent_id || typeof data.guardian_consent_url !== "string") {
        setError(t("missingRequest"));
      } else {
        setIntentId(data.intent_id);
        setGuardianLink(data.guardian_consent_url);
        setGuardianCredentialsLink(typeof data.guardian_whatsapp_link === "string" ? data.guardian_whatsapp_link : "");
        setMessage(t("requestCreated"));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("requestFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function confirmConsent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (displayName.trim().length < 2) {
      setError(`${t("childFullNameLabel")}: ${t("enterName")}`);
      return;
    }
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-guardian-consent", {
        body: {
          token: guardianToken,
          consent_accepted: consentAccepted,
          student_display_name: displayName.trim(),
          date_of_birth: dob
        }
      });
      if (invokeError || data?.error) {
        setError(typeof data?.error === "string" ? data.error : invokeError?.message || t("consentFailed"));
      } else if (typeof data?.registration_id !== "string") {
        setError(t("noRegistrationRef"));
      } else {
        setMessage(t("consentRecorded"));
        setGuardianCompleted(true);
        setGuardianToken("");
        window.history.replaceState({}, "", window.location.pathname);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("consentFailed"));
    } finally {
      setBusy(false);
    }
  }

  const todayIndia = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const registrationStage = guardianToken ? 2 : guardianCompleted ? 3 : guardianLink ? 2 : 1;
  const guardianPhoneValid = /^[6-9][0-9]{9}$/.test(guardianWhatsappPhone);
  const guardianPhoneFeedback = guardianWhatsappPhone.length === 0
    ? t("phoneDigitsRequired")
    : guardianPhoneValid
      ? t("validIndianMobile")
      : guardianWhatsappPhone.length < 10
        ? (10 - guardianWhatsappPhone.length) + t("digitsRemainingSuffix")
        : t("invalidIndianMobilePrefix");
  const registrationStageLabel = guardianToken ? t("guardianConsent") : guardianCompleted ? t("guardianConsentCompleted") : guardianLink ? t("requestCreated") : t("guardianDetailsStep");

  return <div className="panel registration-page">
    <p className="eyebrow">{t("registerEyebrow")}</p>
    <h1>{t("registerTitle")}</h1>
    <section className="registration-overview" aria-label="Registration process and fee">
      <div className="registration-overview-head">
        <span>VATTAMS · R2</span>
        <span>INDIA · ONLINE</span>
      </div>
      <h2>Your registration, clearly guided.</h2>
      <p className="registration-lead">A secure, guardian-led process from consent to participant access.</p>
      <ol className="registration-steps">
        <li><span>01</span><div><strong>Guardian details</strong><small>Enter guardian email and WhatsApp number.</small></div></li>
        <li><span>02</span><div><strong>Consent & participant details</strong><small>Guardian confirms the participant’s name, date of birth and declaration.</small></div></li>
        <li><span>03</span><div><strong>₹399 pre-booking payment</strong><small>Guardian signs in and submits payment details for admin verification.</small></div></li>
        <li><span>04</span><div><strong>Participant access</strong><small>After verification and registration checks, participant login and batch are created.</small></div></li>
        <li><span>05</span><div><strong>Eligibility & balance</strong><small>After eligibility approval, guardian completes the ₹799 balance payment.</small></div></li>
      </ol>
      <div className="registration-fee">
        <div><small>TOTAL COMPETITION FEE</small><strong>₹1,198</strong></div>
        <span><b>₹399</b> Pre-booking <i>+</i> <b>₹799</b> Balance</span>
      </div>
      <p className="registration-footnote">Participant account is not created at the first form step. Payments remain subject to admin verification.</p>
    </section>
    <div className="registration-live-progress" role="status" aria-live="polite">
      <div className="registration-live-progress-copy">
        <span>{t("yourRegistrationProgress").toUpperCase()}</span>
        <strong>{registrationStageLabel}</strong>
      </div>
      <div className="registration-live-track" aria-label={"Registration stage " + registrationStage + " of 5"}>
        {[1,2,3,4,5].map(step => <span key={step} className={step <= registrationStage ? "is-active" : ""} />)}
      </div>
      <small>Stage {registrationStage} of 5 · Your progress updates as each step is completed.</small>
    </div>
    <div className="notice">
      <strong>{t("registerNoticeTitle")}</strong>
      <p>{t("registerIntro")}</p>
      <p>{t("registerPayment")}</p>
      <p>{t("registerDates")}</p>
    </div>
    {!supabaseConfigured || !supabase ? (
      <><p>{t("serviceUnavailable")}</p><span className="status-tag">{t("configRequired")}</span></>
    ) : paymentClock < Date.parse(paymentOpensAt) ? (
      <section className="notice"><strong>{t("opensAt")}</strong><p>{t("locked")}</p></section>
    ) : guardianToken ? (
      <form className="auth-form" onSubmit={confirmConsent}>
        <h3>{t("guardianConsent")}</h3>
        <p className="form-note">இந்த தனிப்பட்ட இணைப்பை Guardian மட்டுமே திறந்து விவரங்களைச் சரிபார்த்து ஒப்புதல் அளிக்க வேண்டும். இதற்குப் Participant login தேவையில்லை.</p>
        <label htmlFor="guardian-student-name">{t("childFullNameLabel")} · குழந்தையின் முழுப் பெயர்</label>
        <input id="guardian-student-name" type="text" autoComplete="name" autoCapitalize="words" spellCheck={false} required minLength={2} maxLength={120} value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Enter child’s full name" />
        <small className="registration-field-help">Enter the child’s full name clearly. Do not enter the guardian’s name.</small>
        <label htmlFor="guardian-student-dob">{t("childDobLabel")} · குழந்தையின் பிறந்த தேதி</label>
        <input id="guardian-student-dob" type="date" required max={todayIndia} aria-describedby="guardian-child-dob-help" autoComplete="bday" value={dob} onChange={e => setDob(e.target.value)} />
        <small id="guardian-child-dob-help" className="registration-field-help">Enter the child’s actual date of birth (day, month and year). Future dates are not accepted.</small>
        <div className="consent-summary"><strong>{t("consentSummary")}</strong><p>{t("consentSummaryText")}</p></div>
        <label className="consent-check"><input type="checkbox" checked={consentAccepted} onChange={e => setConsentAccepted(e.target.checked)} required /> {t("guardianDeclaration")}</label>
        <button className="primary" type="submit" disabled={busy || !consentAccepted}>{busy ? t("confirmingConsent") : t("confirmGuardianConsent")}</button>
      </form>
    ) : guardianCompleted ? (
      <section className="notice">
        <strong>{t("guardianConsentCompleted")}</strong>
        <p>இப்போது Guardian Login-ல் உள்நுழைந்து ₹399 payment செய்ய வேண்டும். Payment verify ஆன பிறகே Participant account மற்றும் Batch உருவாகும்.</p>
        <p><a href="/guardian" onClick={event => { event.preventDefault(); window.dispatchEvent(new CustomEvent("abacus:navigate", { detail: "guardian" })); }}>Open Guardian Login →</a></p>
      </section>
    ) : guardianLink ? (
      <section className="notice">
        <strong>{t("requestCreated")}</strong>
        <p>முதலில் Guardian இந்த இணைப்பைத் திறந்து consent form-ஐ நிரப்ப வேண்டும். Consent முடிந்ததும் Guardian dashboard-ல் ₹399 payment link தோன்றும்.</p>
        <p><strong>Request reference:</strong> <code>{intentId}</code></p>
        {guardianCredentialsLink && <p><a className="primary" href={guardianCredentialsLink} target="_blank" rel="noopener noreferrer">Send Guardian consent and login details on WhatsApp</a></p>}
        <p><a href={guardianLink} target="_blank" rel="noopener noreferrer">Open Guardian consent form</a></p>
      </section>
    ) : (
      <form className="auth-form" onSubmit={submitIntent}>
        <h3>Guardian consent · பாதுகாவலர் ஒப்புதல்</h3>
        <p className="form-note">முதலில் பாதுகாவலரின் விவரங்களை வழங்குங்கள். Guardian consent form-ஐ WhatsApp மூலம் பெற்று ஒப்புதல் அளிப்பார். அதன் பிறகே ₹399 payment செய்ய முடியும்.</p>
        <label htmlFor="competition-slug">{t("competitionCode")}</label>
        <input id="competition-slug" required maxLength={80} value={competitionSlug} onChange={e => setCompetitionSlug(e.target.value)} />
        <label htmlFor="guardian-full-name">{t("guardianFullNameLabel")} · பாதுகாவலர்</label>
        <input id="guardian-full-name" type="text" autoComplete="name" autoCapitalize="words" required minLength={2} maxLength={120} value={guardianFullName} onChange={e => setGuardianFullName(e.target.value)} placeholder="Enter Guardian full name" />
        <label htmlFor="guardian-email">{t("guardianEmail")}</label>
        <input id="guardian-email" type="email" inputMode="email" autoComplete="email" required maxLength={254} value={guardianEmail} onChange={e => setGuardianEmail(e.target.value)} placeholder="parent@example.com" />
        <label htmlFor="guardian-whatsapp">Parent / Guardian WhatsApp Number · பெற்றோர் WhatsApp எண்</label>
        <div className="registration-phone-field">
          <span aria-hidden="true">🇮🇳 +91</span>
          <input id="guardian-whatsapp" type="tel" inputMode="numeric" autoComplete="tel-national" aria-describedby="guardian-phone-help" required maxLength={10} minLength={10} pattern="[6-9][0-9]{9}" value={guardianWhatsappPhone} onChange={e => setGuardianWhatsappPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="9876543210" />
        </div>
        <small id="guardian-phone-help" className="registration-field-help">Enter a 10-digit Indian mobile number. WhatsApp consent details will be sent to this number.</small>
        <small className={guardianPhoneValid ? "registration-phone-feedback is-valid" : "registration-phone-feedback"} aria-live="polite">{guardianPhoneValid ? "✓ " : ""}{guardianPhoneFeedback}</small>
        <button className="primary" type="submit" disabled={busy}>{busy ? "Creating consent form…" : "Continue to Guardian consent →"}</button>
      </form>
    )}
    {message && <p role="status" className="form-success">{message}</p>}
    {error && <p role="alert" className="form-error">{error}</p>}
  </div>;
}


type GuardianRequest = {
  id: string;
  student_name: string;
  preferred_batch_no: number | null;
  expires_at: string;
};

type GuardianRequestForm = {
  studentName: string;
  dob: string;
  accepted: boolean;
};

type GuardianPayment = {
  id: string;
  payment_stage: "prebooking" | "balance";
  status: "pending" | "verified" | "rejected" | string;
  provider_reference: string;
  admin_note: string | null;
};

type GuardianRegistration = {
  id: string;
  public_registration_id: string;
  student_display_name: string;
  eligibility_status: string;
  registration_status: string;
  batch_no: number | null;
  competition_fee_inr: number;
  prebooking_fee_inr: number;
  prebooking_payment_opens_at: string | null;
  payments: GuardianPayment[];
  identity_document?: { document_kind: string; status: string; submitted_at: string; review_note: string | null } | null;
  hall_ticket?: { ticket_number: string; issued_at: string; revoked_at: string | null } | null;
  certificate?: { certificate_number: string; issued_at: string; download_url: string } | null;
};

function CompetitionInfo() {
  const batches = [
    { number: "01", time: "10:30 AM" },
    { number: "02", time: "12:30 PM" },
    { number: "03", time: "03:30 PM" },
    { number: "04", time: "04:30 PM" },
    { number: "05", time: "05:30 PM" },
    { number: "06", time: "06:30 PM" },
  ];
  return <div className="panel competition-page">
    <header className="competition-hero">
      <p className="eyebrow">VATTAMS INTERNATIONAL · R2 CHAMPIONSHIP</p>
      <h1>Competition details &amp; schedule</h1>
      <p className="competition-lead">2027 Online Soroban Championship</p>
      <div className="competition-date-strip">
        <span><small>CHAMPIONSHIP DATE</small><strong>14 February 2027</strong></span>
        <span><small>TIME ZONE</small><strong>Indian Standard Time (IST)</strong></span>
        <span><small>FORMAT</small><strong>Online · India only</strong></span>
      </div>
    </header>
    <section className="competition-section" aria-labelledby="eligibility-title">
      <div className="competition-section-heading"><span>01</span><div><p className="eyebrow">PARTICIPATION</p><h2 id="eligibility-title">Eligibility &amp; verification</h2></div></div>
      <div className="competition-facts">
        <article><h3>Who can participate?</h3><p>Students in India who meet the approved competition eligibility requirements.</p></article>
        <article><h3>Guardian consent</h3><p>A guardian must complete the consent process and manage registration payments.</p></article>
        <article><h3>Admin approval</h3><p>Eligibility is reviewed by the competition team. Only approved registrations receive exam access.</p></article>
      </div>
    </section>
    <section className="competition-section" aria-labelledby="batch-title">
      <div className="competition-section-heading"><span>02</span><div><p className="eyebrow">14 FEBRUARY 2027 · IST</p><h2 id="batch-title">Competition batch schedule</h2></div></div>
      <p className="competition-section-intro">Your assigned batch and start time will appear in your verified participant account.</p>
      <div className="batch-grid">{batches.map(batch => <article className="batch-card" key={batch.number}><small>BATCH {batch.number}</small><strong>{batch.time}</strong><span>14 Feb 2027 · IST</span></article>)}</div>
      <p className="competition-note">Batch allocation is performed after the required pre-booking payment verification and registration checks. Please follow the batch shown in your account.</p>
    </section>
    <section className="competition-section" aria-labelledby="fee-title">
      <div className="competition-section-heading"><span>03</span><div><p className="eyebrow">REGISTRATION PAYMENT</p><h2 id="fee-title">Competition fee</h2></div></div>
      <div className="competition-fee-card">
        <div><small>TOTAL COMPETITION FEE</small><strong>₹1,198</strong><span>₹399 pre-booking + ₹799 balance</span></div>
        <ul><li><b>₹399</b> · Pre-booking payment submitted by guardian.</li><li><b>₹799</b> · Balance payment becomes available after pre-booking verification and eligibility approval.</li></ul>
      </div>
      <p className="competition-note">Submitting a payment reference does not mean the payment is verified. Admin verification is required. The guardian is responsible for payments.</p>
    </section>
    <section className="competition-section competition-integrity">
      <p className="eyebrow">FAIR PLAY · SECURE EXAM</p>
      <h2>One verified competition journey</h2>
      <p>Exam access is controlled by the competition server using the participant's approved registration and assigned schedule. Official questions and answer keys are not published on this information page. Results are released only after moderation and approval.</p>
    </section>
  </div>;
}

function AccountAccess({ guardianOnly = false }: { guardianOnly?: boolean }) {
  const { t, language } = useLanguage();
  const L = learningLabels[language];
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [newGuardianPassword, setNewGuardianPassword] = useState("");
  const [confirmGuardianPassword, setConfirmGuardianPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [accountType, setAccountType] = useState<string | null>(null);
  const [guardianDisplayName, setGuardianDisplayName] = useState("");
  const [participantDisplayName, setParticipantDisplayName] = useState("");
  const [guardianRequests, setGuardianRequests] = useState<GuardianRequest[]>([]);
  const [guardianForms, setGuardianForms] = useState<Record<string, GuardianRequestForm>>({});
  const [guardianRegistrations, setGuardianRegistrations] = useState<GuardianRegistration[]>([]);
  const [guardianPaymentRefs, setGuardianPaymentRefs] = useState<Record<string, string>>({});
  const [guardianIdentityKinds, setGuardianIdentityKinds] = useState<Record<string, string>>({});
  const [guardianIdentityBusyId, setGuardianIdentityBusyId] = useState<string | null>(null);
  const [guardianPracticeSummaries, setGuardianPracticeSummaries] = useState<GuardianPracticeSummary[]>([]);
  const [guardianWeakAreas, setGuardianWeakAreas] = useState<GuardianWeakArea[]>([]);

  async function loadDashboard() {
    if (!supabase) return;
    setDashboardLoading(true);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-guardian-portal", { body: { action: "dashboard" } });
      if (invokeError) {
        let detail = invokeError.message;
        const response = (invokeError as { context?: unknown }).context;
        if (response instanceof Response) {
          try {
            const payload = await response.clone().json() as { error?: string };
            if (typeof payload.error === "string") detail = payload.error;
          } catch { /* Keep the SDK message when the response has no JSON body. */ }
        }
        if (detail.includes("Guardian account is required")) {
          setAccountType("participant");
          throw new Error("இந்த login Participant account. Guardian consent மற்றும் payment-க்கு Guardian account credentials பயன்படுத்தவும்.");
        }
        throw new Error(detail);
      }
      if (data?.error) throw new Error(data.error);
      const resolvedAccountType = typeof data?.account_type === "string" ? data.account_type : "participant";
      setAccountType(resolvedAccountType);
      setGuardianDisplayName(typeof data?.guardian_name === "string" ? data.guardian_name : "");
      setParticipantDisplayName(typeof data?.participant_name === "string" ? data.participant_name : "");
      if (resolvedAccountType === "guardian") {
        const { data: progressData, error: progressError } = await supabase.functions.invoke("abacus-exam-engine", { body: { action: "get_guardian_practice_progress" } });
        if (progressError || progressData?.error) setGuardianPracticeSummaries([]);
        else setGuardianPracticeSummaries(Array.isArray(progressData?.result) ? progressData.result as GuardianPracticeSummary[] : []);
        const { data: weakData, error: weakError } = await supabase.functions.invoke("abacus-exam-engine", { body: { action: "get_guardian_practice_weak_areas" } });
        setGuardianWeakAreas(!weakError && Array.isArray(weakData?.result) ? weakData.result as GuardianWeakArea[] : []);
      } else { setGuardianPracticeSummaries([]); setGuardianWeakAreas([]); }
      const requests = Array.isArray(data?.guardian_requests) ? data.guardian_requests as GuardianRequest[] : [];
      setGuardianRequests(requests);
      setGuardianRegistrations(Array.isArray(data?.guardian_registrations) ? data.guardian_registrations as GuardianRegistration[] : []);
      setGuardianForms(current => {
        const next = { ...current };
        for (const request of requests) if (!next[request.id]) next[request.id] = { studentName: request.student_name || "", dob: "", accepted: false };
        return next;
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load account dashboard.");
    } finally { setDashboardLoading(false); }
  }

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let alive = true;
    // Use the auth event's session snapshot. Do not call getUser() during
    // initialisation: several mounted screens share this client and can
    // contend for the same Auth storage lock during first-login password update.
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      const accountType = typeof session?.user?.user_metadata?.account_type === "string"
        ? session.user.user_metadata.account_type : null;
      setSignedIn(Boolean(session?.user));
      setAccountType(accountType);
      setParticipantDisplayName(typeof session?.user?.user_metadata?.display_name === "string" ? session.user.user_metadata.display_name : "");
      setMustChangePassword(Boolean(session?.user?.user_metadata?.must_change_password));
      // The Guardian endpoint is intentionally restricted to Guardian accounts.
      // Avoid sending Participant and Staff sessions to it just to discover their role.
      if (session?.user && (!accountType || accountType === "guardian")) {
        window.setTimeout(() => { if (alive) void loadDashboard(); }, 0);
      } else {
        setGuardianRequests([]);
        setGuardianRegistrations([]);
        setGuardianPracticeSummaries([]);
        setGuardianWeakAreas([]);
        setDashboardLoading(false);
      }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email: guardianOnly ? authEmailForGuardianIdentifier(username) : authEmailForUsername(username), password: password.trim() });
      if (authError) {
        const authMessage = authError.message.toLowerCase();
        const code = authMessage.includes("not confirmed") ? "AUTH-02" : authMessage.includes("rate") ? "AUTH-03" : "AUTH-01";
        setError(t("invalidLogin") + " (" + code + ")");
      } else {
        const accountType = typeof authData.user?.user_metadata?.account_type === "string"
          ? authData.user.user_metadata.account_type : null;
        setSignedIn(true); setPassword("");
        setAccountType(accountType);
        setMustChangePassword(Boolean(authData.user?.user_metadata?.must_change_password));
        // Release the login spinner before loading the role-specific dashboard.
        setBusy(false);
        if (!accountType || accountType === "guardian") await loadDashboard();
        else {
          setGuardianRequests([]);
          setGuardianRegistrations([]);
          setGuardianPracticeSummaries([]);
          setGuardianWeakAreas([]);
          setDashboardLoading(false);
        }
        setMessage(authData.user?.user_metadata?.must_change_password ? "First login: create your own password to continue." : "Login successful.");
      }
    } catch { setError(t("invalidLogin") + " (AUTH-04)"); }
    finally { setBusy(false); }
  }

  async function changeOwnPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    if (newGuardianPassword.length < 10) { setError("New password must contain at least 10 characters."); return; }
    if (newGuardianPassword !== confirmGuardianPassword) { setError("The new passwords do not match."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      // updateUser reads the authenticated session internally. Avoid calling
      // getSession/getUser first: those calls can contend for the Auth storage
      // lock while the first-login screen is mounted.
      const updatePromise = supabase.auth.updateUser({
        password: newGuardianPassword,
        data: { must_change_password: false }
      });
      let timeoutId: number | undefined;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = window.setTimeout(
          () => reject(new Error("Password update timed out before Supabase responded. Your password may not have changed. Please do not repeat resets; contact support.")),
          20000
        );
      });
      let updateResult: Awaited<typeof updatePromise>;
      try {
        updateResult = await Promise.race([updatePromise, timeoutPromise]);
      } finally {
        if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      }
      if (updateResult.error) throw updateResult.error;
      setMustChangePassword(false);
      setNewGuardianPassword("");
      setConfirmGuardianPassword("");
      setMessage("Password changed successfully. Your account password has been updated.");
      void loadDashboard();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Password could not be changed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmGuardianRequest(requestId: string) {
    if (!supabase) return;
    const form = guardianForms[requestId];
    if (!form?.accepted || form.studentName.trim().length < 2 || !form.dob) {
      setError("Enter the student's full name and date of birth, then accept the Guardian declaration.");
      return;
    }
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-guardian-portal", {
        body: { action: "confirm", intent_id: requestId, student_display_name: form.studentName.trim(), date_of_birth: form.dob, consent_accepted: true }
      });
      if (invokeError || data?.error) throw new Error(data?.error ?? invokeError?.message ?? "Guardian consent could not be saved.");
      setMessage("Guardian consent confirmed. Student registration is submitted for eligibility review.");
      await loadDashboard();
    } catch (e) { setError(e instanceof Error ? e.message : "Guardian consent could not be saved."); }
    finally { setBusy(false); }
  }

  async function uploadGuardianIdentityDocument(registration: GuardianRegistration, file: File) {
    if (!supabase) return;
    const kind = guardianIdentityKinds[registration.id] ?? "guardian_government_id";
    if (file.size < 1 || file.size > 5 * 1024 * 1024) { setError("Document must be 5 MB or smaller."); return; }
    const allowed: Record<string,string> = { "application/pdf":"application/pdf", "image/jpeg":"image/jpeg", "image/png":"image/png" };
    if (!allowed[file.type]) { setError("Choose a PDF, JPG or PNG document."); return; }
    setGuardianIdentityBusyId(registration.id); setError(""); setMessage("");
    try {
      const base64 = await new Promise<string>((resolve,reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read the selected document."));
        reader.onload = () => {
          const value = String(reader.result ?? "");
          const comma = value.indexOf(",");
          if (comma < 0) reject(new Error("Invalid document data."));
          else resolve(value.slice(comma + 1));
        };
        reader.readAsDataURL(file);
      });
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-guardian-portal", {
        body: { action: "upload_identity_document", registration_id: registration.id, document_kind: kind, mime_type: file.type, file_base64: base64 }
      });
      if (invokeError || data?.error) throw new Error(data?.error ?? invokeError?.message ?? "Document upload failed.");
      setMessage("Identity document uploaded securely. Admin verification is pending.");
      await loadDashboard();
    } catch (e) { setError(e instanceof Error ? e.message : "Document upload failed."); }
    finally { setGuardianIdentityBusyId(null); }
  }

  async function submitGuardianPayment(registration: GuardianRegistration, stage: "prebooking" | "balance") {
    if (!supabase || accountType !== "guardian") return;
    const key = registration.id + ":" + stage;
    const reference = (guardianPaymentRefs[key] ?? "").trim();
    if (!/^[A-Za-z0-9-]{6,80}$/.test(reference)) { setError("Enter a valid UPI transaction reference (6–80 letters or digits)."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-registration-payment", {
        body: { registration_id: registration.id, payment_stage: stage, provider_reference: reference }
      });
      if (invokeError || data?.error || !data?.ok) throw new Error(data?.error ?? invokeError?.message ?? "Payment submission failed.");
      setMessage("Guardian payment reference submitted. Admin verification is pending.");
      setGuardianPaymentRefs(current => ({ ...current, [key]: "" }));
      await loadDashboard();
    } catch (e) { setError(e instanceof Error ? e.message : "Payment submission failed."); }
    finally { setBusy(false); }
  }

  async function signOut() {
    if (!supabase) return;
    const { error: authError } = await supabase.auth.signOut();
    if (authError) setError(t("signOutFailed"));
    else { setSignedIn(false); setAccountType(null); setGuardianRequests([]); setGuardianRegistrations([]); setMessage(t("signedOut")); }
  }

  return <div className={`panel account-portal ${guardianOnly ? "guardian-portal" : "participant-portal"}`}>
    <p className="eyebrow">{t("accountEyebrow")}</p>
    <h2>{guardianOnly ? "Guardian Login · பாதுகாவலர்" : t("accountTitle")}</h2>
    {!supabaseConfigured || !supabase ? <span className="status-tag">{t("accountConnection")}</span> :
      signedIn ? <>
        {mustChangePassword ? <section className="auth-form">
          <h3>Create your own password</h3>
          <p>தொடர்வதற்கு முன் உங்களுக்கான புதிய password-ஐ உருவாக்க வேண்டும்.</p>
          <form onSubmit={changeOwnPassword}>
            <label htmlFor="guardian-new-password">Create your password (minimum 10 characters)</label>
            <input id="guardian-new-password" type="password" autoComplete="new-password" minLength={10} required value={newGuardianPassword} onChange={e => setNewGuardianPassword(e.target.value)} />
            <label htmlFor="guardian-confirm-password">Confirm new password</label>
            <input id="guardian-confirm-password" type="password" autoComplete="new-password" minLength={10} required value={confirmGuardianPassword} onChange={e => setConfirmGuardianPassword(e.target.value)} />
            <button className="primary" type="submit" disabled={busy}>{busy ? "Updating password…" : "Save my password & continue"}</button>
          </form>
        </section> : guardianOnly && accountType && accountType !== "guardian" ? <>
          <p role="alert">இந்த account Participant account. Guardian Login-க்கு Guardian credentials தேவை.</p>
          <p className="form-note">புதிய Guardian account உருவாக்க Registration பக்கத்தில் Guardian email மற்றும் WhatsApp number கொடுத்து தொடரவும்.</p>
          <p><a href="/registration" onClick={event => { event.preventDefault(); void signOut(); window.dispatchEvent(new CustomEvent("abacus:navigate", { detail: "register" })); }}>Start Guardian registration →</a></p>
        </> : accountType === "guardian" ? <>
          <h3>Guardian Dashboard · {guardianDisplayName || "Guardian"}</h3>
          <p className="form-note">Guardian Full Name · பாதுகாவலர் பெயர்</p>
          <h2>{guardianDisplayName || "Guardian"}</h2>
          <h3>Consent &amp; registration management</h3>
          <p>உங்கள் Guardian account-க்கு ஒதுக்கப்பட்டுள்ள மாணவர் பதிவு கோரிக்கைகள் இங்கே தெரியும்.</p>
          <button className="secondary" type="button" disabled={dashboardLoading} onClick={() => void loadDashboard()}>{dashboardLoading ? "Loading…" : "Refresh consent requests"}</button>
          {guardianRequests.length === 0 ? <p className="form-note">{dashboardLoading ? "Loading Guardian requests…" : "இப்போது ஒப்புதல் வழங்க வேண்டிய பதிவு கோரிக்கைகள் இல்லை."}</p> :
            guardianRequests.map(request => {
              const form = guardianForms[request.id] ?? { studentName: request.student_name || "", dob: "", accepted: false };
              return <article className="info-card" key={request.id}>
                <span className="card-number">Guardian consent required</span>
                <h3>{request.student_name}</h3>
                <p>Preferred batch: {request.preferred_batch_no} · Expires: {new Date(request.expires_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
                <label htmlFor={"guardian-student-name-" + request.id}>Student full name</label>
                <input id={"guardian-student-name-" + request.id} required minLength={2} maxLength={120} value={form.studentName} onChange={e => setGuardianForms(current => ({ ...current, [request.id]: { ...form, studentName: e.target.value } }))} />
                <label htmlFor={"guardian-student-dob-" + request.id}>Student date of birth</label>
                <input id={"guardian-student-dob-" + request.id} type="date" required value={form.dob} onChange={e => setGuardianForms(current => ({ ...current, [request.id]: { ...form, dob: e.target.value } }))} />
                <label className="consent-check"><input type="checkbox" checked={form.accepted} onChange={e => setGuardianForms(current => ({ ...current, [request.id]: { ...form, accepted: e.target.checked } }))} /> I confirm that I am the parent or legal guardian and I give consent for this student's competition registration.</label>
                <button className="primary" type="button" disabled={busy || !form.accepted || !form.dob || form.studentName.trim().length < 2} onClick={() => void confirmGuardianRequest(request.id)}>{busy ? "Submitting…" : "Confirm Guardian consent"}</button>
              </article>;
            })}
{guardianPracticeSummaries.length > 0 && <section className="auth-form guardian-learning-section">
            <h3>{L.guardianTitle}</h3>
            <p className="form-note">{L.guardianNote}</p>
            {guardianPracticeSummaries.map(student => <article className="info-card" key={student.registration_id}>
              <span className="card-number">{student.public_registration_id}</span><h3>{student.student_name}</h3>
              {(student.completed_practices>=1||student.practice_days>=5||student.completed_practices>=10||student.recent.some(x=>x.percent===100))&&<button className="secondary" type="button" onClick={()=>downloadGuardianAchievementCertificate(student,language)}>{achievementCertificateLabels[language].title} · {achievementCertificateLabels[language].print}</button>}
              <section className="practice-calendar">
                <h4>{weeklyReportLabels[language].title}</h4>
                <button className="secondary" type="button" onClick={() => downloadGuardianWeeklyPdf(student,language)}>{language==="ta"?"PDF அறிக்கை பதிவிறக்கு":language==="hi"?"PDF रिपोर्ट डाउनलोड करें":language==="te"?"PDF నివేదికను డౌన్‌లోడ్ చేయండి":language==="kn"?"PDF ವರದಿಯನ್ನು ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ":language==="ml"?"PDF റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്യുക":"Download PDF report"}</button>
                {(() => { const report=getWeeklyPracticeSummary(student.recent); const labels=weeklyReportLabels[language]; return <><div className="learning-stats">
                  <article><small>{labels.thisWeek} · {labels.practices}</small><strong>{report.currentCount}</strong><small>{labels.average}: {report.currentAverage===null?"—":report.currentAverage+"%"}</small></article>
                  <article><small>{labels.lastWeek} · {labels.practices}</small><strong>{report.previousCount}</strong><small>{labels.average}: {report.previousAverage===null?"—":report.previousAverage+"%"}</small></article>
                  <article><small>{labels.change}</small><strong>{report.change===null?"—":(report.change>0?"+":"")+report.change+"%"}</strong><small>{report.change===null?labels.notEnough:report.change>=5?labels.improved:report.change<=-5?labels.declined:labels.steady}</small></article></div><div className="weekly-visual-grid"><div><span>{labels.thisWeek} · {labels.average}</span><strong>{report.currentAverage===null?"—":report.currentAverage+"%"}</strong><div className="learning-progress-track"><i style={{width:Math.max(0,Math.min(100,report.currentAverage??0))+"%"}}/></div></div><div><span>{labels.lastWeek} · {labels.average}</span><strong>{report.previousAverage===null?"—":report.previousAverage+"%"}</strong><div className="learning-progress-track"><i style={{width:Math.max(0,Math.min(100,report.previousAverage??0))+"%"}}/></div></div></div></>; })()}
              </section>
              <section className="practice-calendar four-week-trend"><h4>{fourWeekTrendLabels[language].title}</h4><div className="four-week-trend-grid">{getFourWeekPracticeTrend(student.recent).map((week,index)=><article key={index}><small>{fourWeekTrendLabels[language].periods[index]}</small><strong>{week.average===null?"—":week.average+"%"}</strong><div className="learning-progress-track"><i style={{width:Math.max(0,Math.min(100,week.average??0))+"%"}}/></div><small>{week.count} {fourWeekTrendLabels[language].practices}</small></article>)}</div>{getFourWeekPracticeTrend(student.recent).every(week=>week.average===null)&&<p className="form-note">{fourWeekTrendLabels[language].empty}</p>}</section><WeeklyAccuracyGoal records={student.recent} language={language}/>
              <section className="practice-calendar">
                <h4>{monthlyReportLabels[language].title}</h4>
                <button className="secondary" type="button" onClick={() => downloadGuardianMonthlyPdf(student,language)}>{language==="ta"?"மாதாந்திர PDF பதிவிறக்கு":language==="hi"?"मासिक PDF डाउनलोड करें":language==="te"?"నెలవారీ PDF డౌన్‌లోడ్":language==="kn"?"ಮಾಸಿಕ PDF ಡೌನ್‌ಲೋಡ್":"Monthly PDF report"}</button><button className="secondary" type="button" onClick={() => downloadGuardianPracticeCsv(student,language)}>{language==="ta"?"CSV பதிவிறக்கு":language==="hi"?"CSV डाउनलोड करें":language==="te"?"CSV డౌన్‌లోడ్":language==="kn"?"CSV ಡೌನ್‌ಲೋಡ್":language==="ml"?"CSV ഡൗൺലോഡ് ചെയ്യുക":"Export CSV"}</button>
                {(() => {const active=getMonthlyPracticeSummary(student.recent).activeDays,goal=20,labels=monthlyGoalLabels[language];return <div className="weekly-goal monthly-goal"><div className="weekly-goal-head"><div><h4>{labels.title}</h4><small>{labels.target}</small></div><strong>{Math.min(goal,active)}/{goal}</strong></div><div className="learning-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(goal,active)}><i style={{width:Math.min(100,active/goal*100)+"%"}}/></div><p>{active>=goal?labels.done:Math.max(0,goal-active)+" "+labels.remaining}</p><small>{labels.note}</small></div>;})()}
                {(() => {const report=getMonthlyPracticeSummary(student.recent),L=monthlyReportLabels[language];return <><p className="form-note">{L.range}</p><div className="learning-stats"><article><small>{L.practices}</small><strong>{report.count}</strong></article><article><small>{L.activeDays}</small><strong>{report.activeDays}/30</strong></article><article><small>{L.average}</small><strong>{report.average===null?"—":report.average+"%"}</strong></article><article><small>{L.best}</small><strong>{report.best===null?"—":report.best+"%"}</strong></article></div></>;})()}
              </section>
              <div className="learning-stats">
                <article><small>{L.completed}</small><strong>{student.completed_practices}</strong></article>
                <article><small>{L.days}</small><strong>{student.practice_days}</strong></article>
                <article><small>{L.average}</small><strong>{student.average_percent}%</strong></article>
                <article><small>{L.best}</small><strong>{student.best_score}/{student.best_total}</strong></article>
              </div>
              <article className="info-card learning-insight"><h4>{performanceInsightLabels[language].title}</h4><p>{getPracticePerformanceInsight(student.recent, language)}</p><small>Based on recent practice scores · not an official competition assessment.</small></article>
              {(()=>{const areas=guardianWeakAreas.filter(area=>area.registration_id===student.registration_id);if(!areas.length)return null;const weakest=[...areas].sort((a,b)=>a.accuracy-b.accuracy)[0],op=weakest.operation as "addition"|"subtraction"|"multiplication"|"division";return <article className="info-card learning-insight"><h4>{focusPlanLabels[language].title} · {weakAreaLabels[language][op]??weakest.operation}</h4><p>{focusPlanLabels[language].tip[op]}</p><small>{weakest.accuracy}% accuracy · based on submitted practice answers.</small></article>;})()}<OperationAccuracyGoal areas={guardianWeakAreas.filter(area=>area.registration_id===student.registration_id)} language={language}/>
              <section className="weak-area-panel"><h4>{weakAreaLabels[language].title}</h4><p className="form-note">{weakAreaLabels[language].subtitle}</p>{guardianWeakAreas.filter(area=>area.registration_id===student.registration_id).length ? <div className="weak-area-grid">{guardianWeakAreas.filter(area=>area.registration_id===student.registration_id).map(area=>{const label=weakAreaLabels[language][area.operation as "addition"|"subtraction"|"multiplication"|"division"]??area.operation;return <article key={area.operation}><div className="weak-area-head"><strong>{label}</strong><b>{area.accuracy}%</b></div><div className="learning-progress-track"><i style={{width:Math.max(0,Math.min(100,area.accuracy))+"%"}}/></div><small>{weakAreaLabels[language].correct}: {area.correct} · {weakAreaLabels[language].incorrect}: {area.incorrect} · {area.attempted} total</small></article>;})}</div>:<p>{weakAreaLabels[language].empty}</p>}</section>
              <section className="practice-calendar"><div className="weekly-goal"><div className="weekly-goal-head"><div><h4>{weeklyGoalLabels[language].title}</h4><small>{weeklyGoalLabels[language].target}</small></div><strong>{Math.min(5,getWeeklyPracticeSummary(student.recent).currentCount)}/5</strong></div><div className="learning-progress-track"><i style={{width:Math.min(100,getWeeklyPracticeSummary(student.recent).currentCount/5*100)+"%"}}/></div><p>{getWeeklyPracticeSummary(student.recent).currentCount>=5?weeklyGoalLabels[language].done:Math.max(0,5-getWeeklyPracticeSummary(student.recent).currentCount)+" "+weeklyGoalLabels[language].remaining}</p><small>{weeklyGoalLabels[language].note}</small></div></section><section className="practice-calendar"><h4>{practiceCalendarLabels[language]}</h4><div className="practice-streak-stats"><div><small>{practiceStreakLabels[language].streak}</small><strong>{getPracticeStreak(student.recent).streak}</strong></div><div><small>{practiceStreakLabels[language].active}</small><strong>{getPracticeStreak(student.recent).activeDays}/30</strong></div></div><div className="learning-badge-grid streak-milestones"><h4>{streakMilestoneLabels[language].title}</h4>{[3,7,14,30].map(days=><article key={days} className={getPracticeStreak(student.recent).streak>=days?"earned":""}><span aria-hidden="true">{getPracticeStreak(student.recent).streak>=days?"★":"☆"}</span><div><strong>{streakMilestoneLabels[language].days(days)}</strong><small>{getPracticeStreak(student.recent).streak>=days?streakMilestoneLabels[language].earned:days-getPracticeStreak(student.recent).streak+" days to go"}</small></div></article>)}</div><div className="practice-calendar-grid" role="group" aria-label={practiceCalendarLabels[language]}>{getPracticeCalendarDays(student.recent).map(day=><span key={day.date} className={day.record?"practice-day completed":"practice-day"} title={day.date+(day.record?" · "+day.record.score+"/"+day.record.total:" · No practice")} aria-label={day.date+(day.record?" · completed":" · no practice")}>{day.record?"✓":""}</span>)}</div></section>
              <FilterablePracticeHistory records={student.recent} language={language} heading={L.recent} mode="guardian" registrationId={student.registration_id}/>
            </article>)}
          </section>}
          {!dashboardLoading && guardianRegistrations.length > 0 && (<section className="auth-form guardian-payment-section">
            <h3>Guardian payments · பாதுகாவலர் கட்டணம்</h3>
            <p className="form-note">போட்டிக் கட்டணத்தை Guardian account மூலமாக மட்டுமே செலுத்த முடியும். Student account-ல் payment வசதி கிடையாது.</p>
            {guardianRegistrations.length === 0 ? <p className="form-note">Consent முடிந்து பதிவு உருவானதும், இங்கே கட்டண விவரங்களும் Pay Now இணைப்பும் வரும்.</p> :
              guardianRegistrations.map(registration => {
                const prebooking = registration.payments.find(p => p.payment_stage === "prebooking");
                const balance = registration.payments.find(p => p.payment_stage === "balance");
                const balanceReady = registration.eligibility_status === "approved" && registration.registration_status === "confirmed" && prebooking?.status === "verified";
                const stage: "prebooking" | "balance" = balanceReady ? "balance" : "prebooking";
                const activePayment = balanceReady ? balance : prebooking;
                const certificate = registration.certificate;
                const amount = balanceReady ? registration.competition_fee_inr - registration.prebooking_fee_inr : registration.prebooking_fee_inr;
                const paymentOpen = !registration.prebooking_payment_opens_at || Date.now() >= Date.parse(registration.prebooking_payment_opens_at);
                const key = registration.id + ":" + stage;
                const upi = "upi://pay?pa=karthika.abl%40oksbi&pn=VATTAMS%20International%20Abacus%20Competition&am=" + amount + "&cu=INR&tn=" + encodeURIComponent((stage === "balance" ? "R2 Balance " : "R2 Prebooking ") + registration.public_registration_id);
                return <article className="info-card" key={registration.id}>
                  <span className="card-number">Registration · {registration.public_registration_id}</span>
                  <h3>{registration.student_display_name}</h3>
                  <p>Eligibility: {registration.eligibility_status.replaceAll("_", " ")} · Batch: {registration.batch_no ?? "Pending"}</p>
                  <section className="auth-form guardian-identity-upload">
                    <h4>Identity proof · அடையாள ஆவணம்</h4>
                    <p className="form-note">Upload any ONE: Parent/Guardian Government ID, Child Birth Certificate, or Child School ID. PDF/JPG/PNG · Max 5 MB. Full Aadhaar number is not requested.</p>
                    {registration.identity_document && <p className={registration.identity_document.status === "verified" ? "form-success" : registration.identity_document.status === "rejected" ? "form-error" : "form-note"}>
                      Document status: <strong>{registration.identity_document.status.replaceAll("_"," ")}</strong>
                      {registration.identity_document.review_note ? " · " + registration.identity_document.review_note : ""}
                    </p>}
                    {registration.identity_document?.status !== "verified" && registration.registration_status === "submitted" && <>
                      <label htmlFor={"identity-kind-"+registration.id}>Document type</label>
                      <select id={"identity-kind-"+registration.id} value={guardianIdentityKinds[registration.id] ?? "guardian_government_id"} onChange={e=>setGuardianIdentityKinds(current=>({...current,[registration.id]:e.target.value}))}>
                        <option value="guardian_government_id">Parent / Guardian Government ID</option>
                        <option value="child_birth_certificate">Child Birth Certificate</option>
                        <option value="child_school_id">Child School ID</option>
                      </select>
                      <label htmlFor={"identity-file-"+registration.id}>Choose document</label>
                      <input id={"identity-file-"+registration.id} type="file" accept="application/pdf,image/jpeg,image/png" disabled={guardianIdentityBusyId===registration.id} onChange={e=>{const file=e.target.files?.[0];if(file)void uploadGuardianIdentityDocument(registration,file);e.currentTarget.value="";}} />
                      <small>Only Admin can view this private document. A new upload replaces the previous pending/rejected file.</small>
                    </>}
                  </section>
                  <p><strong>Pre-booking:</strong> ₹{registration.prebooking_fee_inr} · {prebooking?.status ?? "Not paid"}</p>
                  <p><strong>Balance:</strong> ₹{registration.competition_fee_inr - registration.prebooking_fee_inr} · {balance?.status ?? (balanceReady ? "Due" : "Locked until pre-booking verification and eligibility approval")}</p>
                  {activePayment?.status === "pending" && <p className="form-note">Payment reference submitted: {activePayment.provider_reference}. Waiting for Admin verification.</p>}
                  {activePayment?.status === "verified" && stage === "prebooking" && <p className="form-success">Pre-booking verified. Balance payment will unlock after eligibility approval.</p>}
                  {certificate?.download_url && <div className="guardian-hall-ticket guardian-certificate">
                    <strong>Official Competition Certificate · சான்றிதழ்</strong>
                    <p>{certificate.certificate_number}</p>
                    <small>Issued {new Date(certificate.issued_at).toLocaleDateString("en-IN",{dateStyle:"medium",timeZone:"Asia/Kolkata"})} · QR verification included</small>
                    <button type="button" className="primary" onClick={()=>window.open(certificate.download_url,"_blank","noopener,noreferrer")}>Download PDF certificate</button>
                  </div>}
                  {registration.hall_ticket && !registration.hall_ticket.revoked_at && <div className="guardian-hall-ticket">
                    <strong>Official Hall Ticket · அனுமதிச் சீட்டு</strong>
                    <p>{registration.hall_ticket.ticket_number}</p>
                    <small>Issued {new Date(registration.hall_ticket.issued_at).toLocaleDateString("en-IN",{dateStyle:"medium",timeZone:"Asia/Kolkata"})} · Batch {registration.batch_no ?? "—"}</small>
                    <button type="button" className="secondary" onClick={()=>window.print()}>Print hall ticket</button>
                  </div>}
                  {activePayment?.status === "rejected" && <p className="form-error">Previous payment was rejected. Check the UPI details and submit the correct reference again.</p>}
                  {stage === "balance" && activePayment?.status === "verified" ? <p className="form-success">All registration payments verified.</p> :
                    !paymentOpen && stage === "prebooking" ? <p className="form-note">Pre-booking payment link will open on {new Date(registration.prebooking_payment_opens_at as string).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}.</p> :
                    (!activePayment || activePayment.status === "rejected") && <div className="auth-form">
                      <p><strong>{stage === "balance" ? "Balance payment" : "Pre-booking payment"}: ₹{amount}</strong></p>
                      <p>UPI ID: <strong>karthika.abl@oksbi</strong></p>
                      <p><a className="primary" href={upi}>Pay Now · ₹{amount}</a></p>
                      <label htmlFor={"guardian-upi-ref-" + registration.id}>UPI transaction reference / UTR</label>
                      <input id={"guardian-upi-ref-" + registration.id} value={guardianPaymentRefs[key] ?? ""} onChange={e => setGuardianPaymentRefs(current => ({ ...current, [key]: e.target.value }))} maxLength={80} placeholder="Enter UPI UTR / transaction ID" />
                      <button className="primary" type="button" disabled={busy || !/^[A-Za-z0-9-]{6,80}$/.test((guardianPaymentRefs[key] ?? "").trim())} onClick={() => void submitGuardianPayment(registration, stage)}>{busy ? "Submitting…" : "Submit payment reference"}</button>
                    </div>}
                  {registration.payments.filter(p => p.admin_note).map(p => <p className="form-note" key={p.id}>Admin note: {p.admin_note}</p>)}
                </article>;
              })}
          </section>)}
        </> : <>
          <p>{t("accountSigned")}</p>
          {dashboardLoading && <p className="form-note">Loading account…</p>}
          {(accountType === "participant" || accountType === "student") && <>
            <section className="info-card participant-dashboard-identity"><span className="card-number">{accountType === "student" ? "PAID PRACTICE STUDENT" : "PARTICIPANT DASHBOARD"}</span><h2>{participantDisplayName || (accountType === "student" ? "Paid Practice Student" : "Participant")}</h2><p>{accountType === "student" ? "Paid Practice account" : "Participant / Child Full Name"}</p></section>
            {accountType === "student" ? <><PaidPracticeEnrollment /><PaidPracticeSessionCenter /></> : <PracticeCenter />}
          </>}
        </>}
        <button className="secondary" onClick={signOut}>{t("signOut")}</button>
      </> : <form className="auth-form" onSubmit={signIn}>
        <label htmlFor="participant-username">{t("username")}</label>
        <input id="participant-username" autoComplete="username" required minLength={3} maxLength={guardianOnly ? 254 : 32} value={username} onChange={e => setUsername(e.target.value.toLowerCase())} placeholder={guardianOnly ? "Guardian username or registered email" : t("usernamePlaceholder")} />
        <label htmlFor="participant-password">{t("password")}</label>
        <input id="participant-password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} placeholder={t("passwordPlaceholder")} />
        <button className="primary" type="submit" disabled={busy}>{busy ? t("signingIn") : t("signIn")}</button>
        <p className="form-note">{t("accountPolicy")}</p>
        {guardianOnly && <><p className="form-note">Guardian login: use the username or registered Guardian email. Password is case-sensitive.</p><p className="form-note">புதிய Guardian account வேண்டுமா? <a href="/registration" onClick={event => { event.preventDefault(); window.dispatchEvent(new CustomEvent("abacus:navigate", { detail: "register" })); }}>Registration தொடங்கவும் →</a></p></>}
      </form>}
    {message && <p role="status" className="form-success">{message}</p>}
    {error && <p role="alert" className="form-error">{error}</p>}
  </div>;
}

function AdminConsole() {
  const { t } = useLanguage();
  const [competitionId, setCompetitionId] = useState("");
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [rulesVersion, setRulesVersion] = useState("1.0");
  const [ageCutoff, setAgeCutoff] = useState("");
  const [registrationOpens, setRegistrationOpens] = useState("");
  const [registrationCloses, setRegistrationCloses] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [duration, setDuration] = useState("1800");
  const [ageGroupsJson, setAgeGroupsJson] = useState('[\n  { "code": "OPEN", "label": "Age group", "min_age_months": 0, "max_age_months": 1200, "question_count": 30, "duration_seconds": 1800 }\n]');
  const [reviewId, setReviewId] = useState("");
  const [eligibilityCandidates, setEligibilityCandidates] = useState<Array<{id:string;student_display_name:string;public_registration_id:string;date_of_birth:string;eligibility_status:string;registration_status:string;batch_no:number|null}>>([]);
  const [eligibilityLoaded, setEligibilityLoaded] = useState(false);
  const [identityDocuments, setIdentityDocuments] = useState<Array<{registration_id:string;document_kind:string;mime_type:string;file_size_bytes:number;status:string;submitted_at:string;review_note:string|null;signed_url:string|null;registration:{student_display_name:string;public_registration_id:string;date_of_birth:string}}>>([]);
  const [identityDocumentsLoaded, setIdentityDocumentsLoaded] = useState(false);
  const [decision, setDecision] = useState<"approved" | "rejected" | "needs_information">("approved");
  const [reviewNote, setReviewNote] = useState("");
  const [approvedRegistrations, setApprovedRegistrations] = useState<Array<{id:string;student_display_name:string;date_of_birth:string;batch_no:number|null;age_group?:{code:string;label:string}|null}>>([]);
  const [registrationLeads, setRegistrationLeads] = useState<Array<{id:string;full_name:string;mobile_number:string;age_years:number;email:string;status:string;created_at:string}>>([]);
  const [registrationLeadsLoaded, setRegistrationLeadsLoaded] = useState(false);
  const [pendingPayments, setPendingPayments] = useState<Array<{id:string;registration_id:string;payment_stage:string;amount_inr:number;provider_reference:string;status:string;submitted_at:string;registrations:{student_display_name:string;date_of_birth:string;batch_no:number|null;public_registration_id:string}}>>([]);
  const [pendingPaymentsLoaded, setPendingPaymentsLoaded] = useState(false);
  const [paymentWhatsappLink, setPaymentWhatsappLink] = useState("");
  const [batchListLoaded, setBatchListLoaded] = useState(false);
  const [auditEvents, setAuditEvents] = useState<Array<{id:number;actor_user_id:string|null;actor_kind:string;action:string;entity_type:string;entity_id:string|null;created_at:string}>>([]);
  const [auditEventsLoaded, setAuditEventsLoaded] = useState(false);
  const [resultCandidates, setResultCandidates] = useState<Array<{attempt_id:string;registration_id:string;public_registration_id:string|null;student_display_name:string;age_group_id:string;age_group_label:string;attempt_status:string;score:number;submitted_at:string|null;publication_id:string|null;result_status:string|null;published_score:number|null;rank_position:number|null;published_at:string|null}>>([]);
  const [resultCandidatesLoaded, setResultCandidatesLoaded] = useState(false);
  const [certificateBusyId, setCertificateBusyId] = useState<string | null>(null);
  const [hallTicketCandidates, setHallTicketCandidates] = useState<Array<{registration_id:string;public_registration_id:string|null;student_display_name:string;age_group_label:string;batch_no:number;ticket_id:string|null;ticket_number:string|null;ticket_issued_at:string|null;ticket_revoked_at:string|null;attendance_status:string|null;checked_in_at:string|null}>>([]);
  const [hallTicketsLoaded, setHallTicketsLoaded] = useState(false);
  const [examControlRoom, setExamControlRoom] = useState<{sessions:Array<{attempt_id:string;student_display_name:string;public_registration_id:string|null;batch_no:number|null;age_group_label:string;status:string;started_at:string|null;deadline_at:string|null;heartbeat_age_seconds:number|null;seconds_until_deadline:number|null;stale_heartbeat:boolean}>;active_count:number;stale_heartbeat_count:number;loaded_at:string;scope:string}|null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<Array<{student_display_name:string;public_registration_id:string|null;age_group_label:string;batch_no:number;attendance_status:string;checkin_method:string;checked_in_at:string}>>([]);
  const [attendanceLoaded, setAttendanceLoaded] = useState(false);
  const [ticketNumberInput, setTicketNumberInput] = useState("");
  const [checkInResult, setCheckInResult] = useState<{student_display_name:string;public_registration_id:string|null;age_group_label:string;batch_no:number;attendance_status:string;checked_in_at:string;already_checked_in:boolean}|null>(null);
  const [paymentReconciliation, setPaymentReconciliation] = useState<{
    paymentRecordCount:number;prebooking:{verifiedCount:number;verifiedAmount:number;pendingCount:number;rejectedCount:number};
    balance:{verifiedCount:number;verifiedAmount:number;pendingCount:number;rejectedCount:number};
    prebookingVerifiedRegistrations:number;fullyPaidCount:number;balanceDueCount:number;expectedTotalInr:number;
    verifiedTotalInr:number;outstandingBalanceInr:number;duplicateReferenceGroups:number;amountMismatchCount:number;
    reconciledAt:string;scope:string
  } | null>(null);
  const resultsCompetitionId = "0e9bd1aa-9380-41e7-81fb-94b094448a72";
  const [reportFrom, setReportFrom] = useState("");
  const [reportTo, setReportTo] = useState("");
  const [reportGeneratedAt, setReportGeneratedAt] = useState("");
  const formatReportTimestamp = () => new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"medium",timeZone:"Asia/Kolkata"}).format(new Date());
  function printAdminReport() {
    setReportGeneratedAt(formatReportTimestamp());
    window.setTimeout(() => window.print(), 100);
  }
  const reportDateMatch = (value: string) => {
    const day = String(value ?? "").slice(0,10);
    return (!reportFrom || day >= reportFrom) && (!reportTo || day <= reportTo);
  };
  const filteredReportLeads = registrationLeads.filter(item => reportDateMatch(item.created_at));
  const filteredReportPayments = pendingPayments.filter(item => reportDateMatch(item.submitted_at));
  const reportRecordCount = (registrationLeadsLoaded ? filteredReportLeads.length : 0) + (pendingPaymentsLoaded ? filteredReportPayments.length : 0) + (eligibilityLoaded ? eligibilityCandidates.length : 0) + (batchListLoaded ? approvedRegistrations.length : 0);
  const reportLoadedModules = [registrationLeadsLoaded ? "Registration enquiries" : null,pendingPaymentsLoaded ? "Payment reviews" : null,eligibilityLoaded ? "Eligibility reviews" : null,batchListLoaded ? "Approved participants" : null].filter(Boolean).join(", ") || "No modules loaded";
  function exportAdminReport() {
    const period = reportFrom || reportTo ? (reportFrom || "Start") + " to " + (reportTo || "Present") : "All available dates";
    const rows: string[][] = [
      ["Report classification","CONFIDENTIAL - FOR AUTHORISED ADMIN USE ONLY","","","","",""],
      ["Generated at",formatReportTimestamp() + " IST","","","","",""],
      ["Report period",period,"","","","",""],
      ["Admin role",staffRole === "super_admin" ? "Super Admin" : "Competition Admin","","","","",""],
      ["Competition","VATTAMS International Abacus Championship 2027 · 14 February 2027 · India","","","","",""],
      ["Data scope","Loaded records only","","","","",""],
      ["Loaded modules",reportLoadedModules,"","","","",""],
      ["Total included records",String(reportRecordCount),"","","","",""],
      ["Module","Record ID","Name","Status","Amount INR","Date","Reference"]
    ];
    if (registrationLeadsLoaded) filteredReportLeads.forEach(item => rows.push(["Registration enquiry",item.id,item.full_name,item.status,"",item.created_at,item.mobile_number]));
    if (pendingPaymentsLoaded) filteredReportPayments.forEach(item => rows.push(["Payment review",item.id,item.registrations?.student_display_name ?? "",item.status,String(item.amount_inr),item.submitted_at,item.provider_reference]));
    if (eligibilityLoaded) eligibilityCandidates.forEach(item => rows.push(["Eligibility review",item.id,item.student_display_name,item.eligibility_status,"",item.date_of_birth,item.public_registration_id]));
    if (batchListLoaded) approvedRegistrations.forEach(item => rows.push(["Approved participant",item.id,item.student_display_name,item.batch_no == null ? "Unassigned" : "Batch " + item.batch_no,"",item.date_of_birth,item.age_group?.label ?? ""]));
    rows.push(["Total exported records",String(reportRecordCount),"","","","",""]);
    const csv = rows.map(row => row.map(value => '"' + String(value ?? "").replace(/"/g,'""') + '"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv],{type:"text/csv;charset=utf-8;"}));
    const link = document.createElement("a"); link.href = url; const range = reportFrom || reportTo ? "-" + (reportFrom || "start") + "-to-" + (reportTo || "end") : "-all-dates"; link.download = "vattams-abacus-admin-report" + range + ".csv"; document.body.appendChild(link); link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  const [selectedRegistrationId, setSelectedRegistrationId] = useState("");
  const [batchNo, setBatchNo] = useState("1");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [staffRole, setStaffRole] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signInUsername, setSignInUsername] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState("");
  const [newWhatsappPhone, setNewWhatsappPhone] = useState("");
  const [newAccountType, setNewAccountType] = useState("staff");
  const [newPracticeAgeGroupId, setNewPracticeAgeGroupId] = useState("56fac3dd-ed53-46cf-b3cb-551902476d0b");
  const [createdCredential, setCreatedCredential] = useState<{name:string;username:string;password:string;whatsappLink:string|null}|null>(null);
  const [newContactEmail, setNewContactEmail] = useState("");
  const [bootstrapSecret, setBootstrapSecret] = useState("");
  const [bootstrapUsername, setBootstrapUsername] = useState("admin");
  const [bootstrapPassword, setBootstrapPassword] = useState("");
  const [pendingUsername, setPendingUsername] = useState("");
  const [pendingType, setPendingType] = useState("participant");
  const [pendingPhone, setPendingPhone] = useState("");
  const [pendingAccounts, setPendingAccounts] = useState<Array<{id:string;username:string;account_type:string;whatsapp_phone:string}>>([]);
  const [userAccounts, setUserAccounts] = useState<Array<{user_id:string;username:string;display_name:string|null;whatsapp_phone:string|null;account_type:string;created_at:string|null;is_active:boolean}>>([]);
  const [whatsappLink, setWhatsappLink] = useState("");
  const [temporaryCredential, setTemporaryCredential] = useState("");
  const [contactPhones, setContactPhones] = useState<Record<string,string>>({});
  const [contactNames, setContactNames] = useState<Record<string,string>>({});


  useEffect(() => {
    if (!supabase) { setAuthReady(true); return; }
    const client = supabase;
    let alive = true;
    const verify = async (email: string | null) => {
      setSignedInEmail(email);
      setStaffRole(null);
      window.dispatchEvent(new CustomEvent("abacus:super-admin-status", { detail: false }));
      if (!email) { setAuthReady(true); return; }
      setAuthReady(false);
      const { data, error: accessError } = await client.functions.invoke("abacus-admin-workflow", {
        body: { action: "check_access" }
      });
      if (!alive) return;
      if (accessError) setError(accessError.message);
      else if (data?.authorized && typeof data.role === "string") {
        setStaffRole(data.role);
        window.dispatchEvent(new CustomEvent("abacus:super-admin-status", { detail: data.role === "super_admin" }));
      } else setError("This account has no active Admin / Staff role. Contact the super admin.");
      setAuthReady(true);
    };
    // INITIAL_SESSION and subsequent auth events provide the user snapshot;
    // defer the function call so no Auth work runs inside the auth callback.
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => { if (alive) void verify(session?.user?.email ?? null); }, 0);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  async function sendStaffSignIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setAuthBusy(true); setError(""); setMessage("");
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: authEmailForUsername(signInUsername), password: signInPassword
      });
      if (authError) setError("Username or password is incorrect, or the account is inactive.");
      else { setSignInPassword(""); setMessage("Signed in. Checking Admin / Staff permission…"); }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign in failed.");
    } finally { setAuthBusy(false); }
  }

  async function bootstrapAdmin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setError("Supabase client is not configured in this build."); return; }
    setAuthBusy(true); setError(""); setMessage("");
    const endpoint = "/api/bootstrap-admin";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bootstrap_admin",
          bootstrap_secret: bootstrapSecret,
          username: bootstrapUsername.trim().toLowerCase(),
          password: bootstrapPassword
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) setError(data?.error || data?.message || `Setup request failed (HTTP ${response.status}).`);
      else if (data?.error) setError(data.error);
      else {
        setMessage("First Admin created. Sign in below using the credentials you just created.");
        setBootstrapSecret(""); setBootstrapPassword(""); setSignInUsername(bootstrapUsername);
      }
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : String(cause);
      setError("Browser could not reach the setup service: " + detail + ". The browser blocked the request before it reached the server.");
    } finally { setAuthBusy(false); }
  }

  async function staffSignOut() {
    if (!supabase) return;
    const { error: authError } = await supabase.auth.signOut();
    if (authError) setError(authError.message);
    else { setStaffRole(null); setMessage("Signed out successfully."); }
  }

  async function callAdmin(action: string, payload: Record<string, unknown>) {
    if (!supabase) { setError("Supabase is not configured in this deployment."); return; }
    setBusy(true); setError(""); setMessage("");
    const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", {
      body: { action, ...payload }
    });
    setBusy(false);
    if (invokeError) setError(invokeError.message);
    else setMessage(JSON.stringify(data));
  }


  async function loadRegistrationLeads() {
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "list_registration_support_leads" } });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Unable to load enquiries.");
      else { setRegistrationLeads(Array.isArray(data?.result) ? data.result : []); setRegistrationLeadsLoaded(true); }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load enquiries."); }
    finally { setBusy(false); }
  }

  async function loadPendingPayments() {
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "list_pending_registration_payments" } });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Unable to load pending payments.");
      else { setPendingPayments(Array.isArray(data?.result) ? data.result : []); setPendingPaymentsLoaded(true); }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load pending payments."); }
    finally { setBusy(false); }
  }

  async function reviewPayment(paymentId: string, decision: "verified" | "rejected") {
    if (!supabase) return;
    const note = decision === "rejected" ? (window.prompt("Reason for rejecting this payment (required):") ?? "").trim() : (window.prompt("Optional verification note:") ?? "").trim();
    if (decision === "rejected" && !note) { setError("Enter a rejection reason. No payment status was changed."); return; }
    if (!window.confirm(decision === "verified" ? "Confirm that the UPI transaction is visible in the receiving account and verify this payment?" : "Reject this payment reference?")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", {
        body: { action: "review_registration_payment", payment_id: paymentId, decision, note }
      });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Payment review failed.");
      else { setMessage(data?.message ?? "Payment review saved."); setPaymentWhatsappLink(typeof data?.guardian_whatsapp_credentials_link === "string" ? data.guardian_whatsapp_credentials_link : ""); await loadPendingPayments(); }
    } catch (e) { setError(e instanceof Error ? e.message : "Payment review failed."); }
    finally { setBusy(false); }
  }

  async function loadApprovedRegistrations() {
    if (!supabase) { setError("Supabase is not configured."); return; }
    setBusy(true); setError(""); setMessage("");
    const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "list_approved_registrations" } });
    setBusy(false);
    if (invokeError || data?.error) { setError(invokeError?.message ?? data.error); return; }
    const rows = Array.isArray(data?.result?.registrations) ? data.result.registrations : [];
    setApprovedRegistrations(rows);
    setSelectedRegistrationId(rows[0]?.id ?? "");
    setBatchListLoaded(true);
    setMessage(rows.length ? rows.length + " approved registrations loaded." : "No approved registrations yet.");
  }

  async function loadPendingAccounts() {
    if (!supabase) return;
    const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "list_pending_accounts" } });
    if (invokeError) setError(invokeError.message);
    else setPendingAccounts(Array.isArray(data?.result) ? data.result : []);
  }

  async function loadUserAccounts() {
    if (!supabase) return;
    setBusy(true); setError(""); setTemporaryCredential("");
    const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "list_accounts" } });
    setBusy(false);
    if (invokeError) setError(invokeError.message);
    else if (data?.error) setError(data.error);
    else setUserAccounts(Array.isArray(data?.result) ? data.result : []);
  }
  async function manageUserAccount(action: "set_account_active" | "reset_account_password" | "save_account_contact", item: {user_id:string;username:string;display_name:string|null;is_active:boolean}, phone?: string) {
    if (!supabase) return;
    if (action === "set_account_active" && !window.confirm(`${item.is_active ? t("deactivate") : t("activate")} ${item.username}'s account?`)) return;
    if (action === "reset_account_password" && !window.confirm(`Generate a new temporary password for ${item.username}? The current password will stop working.`)) return;
    setBusy(true); setError(""); setMessage(""); setTemporaryCredential("");
    const body = action === "set_account_active"
      ? { action, target_user_id: item.user_id, is_active: !item.is_active }
      : action === "save_account_contact"
        ? { action, target_user_id: item.user_id, whatsapp_phone: phone ?? "", display_name: contactNames[item.user_id] ?? item.display_name ?? item.username }
        : { action, target_user_id: item.user_id };
    const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body });
    setBusy(false);
    if (invokeError) setError(invokeError.message);
    else if (data?.error) setError(data.error);
    else if (action === "reset_account_password") {
      setTemporaryCredential(data?.result?.temporary_password ?? "");
      setWhatsappLink(data?.result?.whatsapp_link ?? "");
      setMessage(data?.result?.message ?? "Password reset.");
    } else if (action === "save_account_contact") {
      const saved = data?.result;
      if (!saved?.user_id && !saved?.username) {
        setError("Save was not confirmed by the server. Please try again.");
        return;
      }
      setUserAccounts(current => current.map(account => account.user_id === item.user_id
        ? { ...account, display_name: saved.display_name, whatsapp_phone: saved.whatsapp_phone }
        : account));
      setContactNames(current => ({ ...current, [item.user_id]: saved.display_name }));
      setContactPhones(current => ({ ...current, [item.user_id]: saved.whatsapp_phone }));
      setMessage(`${item.username}: name and WhatsApp number saved successfully.`);
    } else {
      setMessage(`${item.username}: account ${data?.result?.is_active ? "activated" : "deactivated"}.`);
      await loadUserAccounts();
    }
  }
  async function submitPendingAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await callAdmin("create_pending_account", { username: pendingUsername.trim().toLowerCase(), account_type: pendingType, whatsapp_phone: pendingPhone });
    setPendingUsername(""); setPendingPhone("");
  }
  async function approvePending(id: string) {
    if (!supabase) return;
    setBusy(true); setError(""); setMessage(""); setWhatsappLink("");
    const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "approve_pending_account", pending_id: id } });
    setBusy(false);
    if (invokeError) setError(invokeError.message);
    else { setMessage(data?.result?.message ?? "Account approved."); setWhatsappLink(data?.result?.whatsapp_link ?? ""); await loadPendingAccounts(); }
  }
  async function rejectPending(id: string) {
    await callAdmin("reject_pending_account", { pending_id: id });
    await loadPendingAccounts();
  }

  const toIso = (value: string) => value ? new Date(value).toISOString() : null;

  async function saveConfiguration(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let ageGroups: unknown;
    try { ageGroups = JSON.parse(ageGroupsJson); }
    catch { setError("Age groups must be valid JSON."); return; }
    if (!Array.isArray(ageGroups) || ageGroups.length === 0) {
      setError("Add at least one age group."); return;
    }
    await callAdmin("save_configuration", {
      competition_id: competitionId.trim() || null,
      config: {
        slug: slug.trim(), title: title.trim(), description: description.trim(),
        status: "draft", rules_version: rulesVersion.trim(), age_cutoff_date: ageCutoff,
        registration_opens_at: toIso(registrationOpens),
        registration_closes_at: toIso(registrationCloses),
        starts_at: toIso(startsAt), ends_at: toIso(endsAt),
        duration_seconds: Number(duration), age_groups: ageGroups
      }
    });
  }

  async function loadIdentityDocuments() {
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "list_identity_documents" } });
      if (invokeError || data?.error) throw new Error(data?.error ?? invokeError?.message ?? "Unable to load identity documents.");
      setIdentityDocuments(Array.isArray(data?.result) ? data.result : []);
      setIdentityDocumentsLoaded(true);
      setMessage("Identity verification queue refreshed.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load identity documents."); }
    finally { setBusy(false); }
  }

  async function reviewIdentityDocument(registrationId: string, decision: "verified" | "rejected") {
    const note = window.prompt(decision === "verified" ? "Optional verification note:" : "Reason for rejection (required):", "");
    if (note === null) return;
    if (decision === "rejected" && note.trim().length < 3) { setError("Enter a short rejection reason."); return; }
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", {
        body: { action: "review_identity_document", registration_id: registrationId, decision, note: note.trim() }
      });
      if (invokeError || data?.error) throw new Error(data?.error ?? invokeError?.message ?? "Identity review failed.");
      setMessage("Identity document " + decision + ".");
      await loadIdentityDocuments();
    } catch (e) { setError(e instanceof Error ? e.message : "Identity review failed."); }
    finally { setBusy(false); }
  }

  async function loadEligibilityCandidates() {
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "list_eligibility_candidates" } });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Unable to load paid candidates.");
      else {
        setEligibilityCandidates(Array.isArray(data?.result) ? data.result : []);
        setEligibilityLoaded(true);
        setMessage((data?.result?.length ?? 0) + " paid candidates awaiting eligibility review.");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load paid candidates."); }
    finally { setBusy(false); }
  }

  async function loadExamControlRoom() {
    if (!supabase || !["super_admin","competition_admin"].includes(staffRole ?? "")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "get_exam_control_room" } });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Unable to load live exam sessions.");
      else { setExamControlRoom(data?.result ?? null); setMessage("Live exam control room refreshed."); }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load live exam sessions."); }
    finally { setBusy(false); }
  }

  async function loadHallTicketCandidates() {
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "list_hall_ticket_candidates" } });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Unable to load hall tickets.");
      else { setHallTicketCandidates(Array.isArray(data?.result) ? data.result : []); setHallTicketsLoaded(true); setMessage("Eligible hall ticket records loaded."); }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load hall tickets."); }
    finally { setBusy(false); }
  }

  async function issueHallTickets() {
    if (!supabase || !window.confirm("Issue hall tickets only to fully paid, approved and batch-assigned participants?")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "issue_hall_tickets" } });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Hall ticket issue failed.");
      else { setMessage((data?.result?.issued_count ?? 0) + " hall tickets issued."); await loadHallTicketCandidates(); }
    } catch (e) { setError(e instanceof Error ? e.message : "Hall ticket issue failed."); }
    finally { setBusy(false); }
  }

  async function checkInHallTicket() {
    if (!supabase || !ticketNumberInput.trim()) { setError("Enter or scan the hall ticket number."); return; }
    setBusy(true); setError(""); setMessage(""); setCheckInResult(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "check_in_hall_ticket", ticket_number: ticketNumberInput.trim(), method: "manual" } });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Ticket check-in failed.");
      else { setCheckInResult(data?.result ?? null); setMessage(data?.result?.already_checked_in ? "This participant was already checked in." : "Attendance marked present."); setTicketNumberInput(""); await loadAttendanceRecords(); }
    } catch (e) { setError(e instanceof Error ? e.message : "Ticket check-in failed."); }
    finally { setBusy(false); }
  }

  async function loadAttendanceRecords() {
    if (!supabase) return;
    setBusy(true); setError("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "list_attendance" } });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Unable to load attendance.");
      else { setAttendanceRecords(Array.isArray(data?.result) ? data.result : []); setAttendanceLoaded(true); }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load attendance."); }
    finally { setBusy(false); }
  }

  async function loadPaymentReconciliation() {
    if (!supabase || !["super_admin","competition_admin"].includes(staffRole ?? "")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "get_payment_reconciliation" } });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Unable to reconcile payments.");
      else {
        setPaymentReconciliation(data?.result ?? null);
        setMessage("Payment reconciliation completed from recorded payment entries.");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to reconcile payments."); }
    finally { setBusy(false); }
  }

  async function loadResultCandidates() {
    if (!supabase || !["super_admin","competition_admin"].includes(staffRole ?? "")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "list_result_candidates", competition_id: resultsCompetitionId } });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Unable to load result review queue.");
      else {
        setResultCandidates(Array.isArray(data?.result) ? data.result : []);
        setResultCandidatesLoaded(true);
        setMessage((data?.result?.length ?? 0) + " result records loaded.");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load result review queue."); }
    finally { setBusy(false); }
  }

  async function moderateResult(item: typeof resultCandidates[number], decision: "approve"|"withhold"|"correct"|"revoke") {
    if (!supabase) return;
    let reason: string | null = null;
    let correctedScore: number | undefined;
    if (decision === "correct") {
      const scoreText = window.prompt("Enter corrected score (number only):", String(item.published_score ?? item.score));
      if (scoreText === null) return;
      correctedScore = Number(scoreText);
      if (!Number.isFinite(correctedScore) || correctedScore < 0) { setError("Enter a valid score of 0 or more."); return; }
      reason = window.prompt("Reason for score correction (required):")?.trim() ?? "";
      if (reason.length < 5) { setError("Please enter a correction reason (at least 5 characters)."); return; }
    } else if (decision !== "approve") {
      reason = window.prompt("Reason for " + decision + " (required):")?.trim() ?? "";
      if (reason.length < 5) { setError("Please enter a reason (at least 5 characters)."); return; }
    }
    const actionLabel = decision === "approve" ? "approve" : decision;
    if (!window.confirm(item.student_display_name + " — " + actionLabel + " result?")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", {
        body: { action: "review_result", attempt_id: item.attempt_id, decision, reason, ...(decision === "correct" ? { corrected_score: correctedScore } : {}) }
      });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Result review failed.");
      else {
        setMessage("Result " + decision + " saved. Publication is still separate.");
        await loadResultCandidates();
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Result review failed."); }
    finally { setBusy(false); }
  }

  async function publishApprovedResults() {
    if (!supabase || !window.confirm("Publish all approved results and calculate age-group ranks? This makes them visible after participant portal support is enabled.")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "publish_results", competition_id: resultsCompetitionId } });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Result publication failed.");
      else {
        setMessage((data?.result?.published_count ?? 0) + " results published with age-group ranks.");
        await loadResultCandidates();
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Result publication failed."); }
    finally { setBusy(false); }
  }

  async function issueResultCertificate(item: typeof resultCandidates[number]) {
    if (!supabase || !item.publication_id || !item.published_at || !["approved","corrected"].includes(item.result_status ?? "")) return;
    if (!window.confirm("Issue the official PDF certificate for " + item.student_display_name + "?")) return;
    setCertificateBusyId(item.publication_id); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-certificate-issue", { body: { publication_id: item.publication_id } });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Certificate issue failed.");
      else {
        setMessage("Certificate " + data.certificate_number + " issued. QR verification is included.");
        if (data.download_url) window.open(data.download_url, "_blank", "noopener,noreferrer");
        else setError("Certificate issued, but a temporary download link could not be created. Contact the administrator.");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Certificate issue failed."); }
    finally { setCertificateBusyId(null); }
  }

  async function loadAuditEvents() {
    if (!supabase || staffRole !== "super_admin") return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "list_audit_events", limit: 50 } });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Unable to load activity log.");
      else {
        setAuditEvents(Array.isArray(data?.result) ? data.result : []);
        setAuditEventsLoaded(true);
        setMessage("Latest " + (data?.result?.length ?? 0) + " admin activity events loaded.");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load activity log."); }
    finally { setBusy(false); }
  }

  // Silently refresh every admin data panel without changing action buttons or form state.
  useEffect(() => {
    if (!authReady || !signedInEmail || !staffRole || !supabase) return;
    let active = true;
    let refreshing = false;
    const client = supabase;
    const isCompetitionAdmin = ["super_admin","competition_admin"].includes(staffRole);
    const refreshDashboardData = async () => {
      if (!active || refreshing || document.visibilityState !== "visible") return;
      refreshing = true;
      const invoke = async (action: string, payload: Record<string, unknown> = {}) => {
        const { data, error: invokeError } = await client.functions.invoke("abacus-admin-workflow", { body: { action, ...payload } });
        if (invokeError || data?.error) return null;
        return data?.result ?? null;
      };
      try {
        const tasks: Promise<void>[] = [
          (async () => { const result = await invoke("list_registration_support_leads"); if (result !== null) { setRegistrationLeads(Array.isArray(result) ? result : []); setRegistrationLeadsLoaded(true); } })(),
          (async () => { const result = await invoke("list_pending_registration_payments"); if (result !== null) { setPendingPayments(Array.isArray(result) ? result : []); setPendingPaymentsLoaded(true); } })(),
          (async () => { const result = await invoke("list_eligibility_candidates"); if (result !== null) { setEligibilityCandidates(Array.isArray(result) ? result : []); setEligibilityLoaded(true); } })(),
          (async () => { const result = await invoke("list_approved_registrations"); if (result !== null) { const rows = Array.isArray(result?.registrations) ? result.registrations : []; setApprovedRegistrations(rows); setBatchListLoaded(true); setSelectedRegistrationId(current => current || rows[0]?.id || ""); } })()
        ];
        if (isCompetitionAdmin) {
          tasks.push(
            (async () => { const result = await invoke("list_hall_ticket_candidates"); if (result !== null) { setHallTicketCandidates(Array.isArray(result) ? result : []); setHallTicketsLoaded(true); } })(),
            (async () => { const result = await invoke("list_attendance"); if (result !== null) { setAttendanceRecords(Array.isArray(result) ? result : []); setAttendanceLoaded(true); } })(),
            (async () => { const result = await invoke("list_result_candidates", { competition_id: resultsCompetitionId }); if (result !== null) { setResultCandidates(Array.isArray(result) ? result : []); setResultCandidatesLoaded(true); } })(),
            (async () => { const result = await invoke("get_exam_control_room"); if (result !== null) setExamControlRoom(result); })(),
            (async () => { const result = await invoke("get_payment_reconciliation"); if (result !== null) setPaymentReconciliation(result); })()
          );
        } else if (staffRole === "support") {
          tasks.push((async () => { const result = await invoke("list_attendance"); if (result !== null) { setAttendanceRecords(Array.isArray(result) ? result : []); setAttendanceLoaded(true); } })());
        }
        if (staffRole === "super_admin") {
          tasks.push(
            (async () => { const result = await invoke("list_audit_events", { limit: 50 }); if (result !== null) { setAuditEvents(Array.isArray(result) ? result : []); setAuditEventsLoaded(true); } })(),
            (async () => { const result = await invoke("list_accounts"); if (result !== null) setUserAccounts(Array.isArray(result) ? result : []); })(),
            (async () => { const result = await invoke("list_pending_accounts"); if (result !== null) setPendingAccounts(Array.isArray(result) ? result : []); })()
          );
        }
        await Promise.all(tasks);
      } finally { refreshing = false; }
    };
    void refreshDashboardData();
    const timer = window.setInterval(() => { void refreshDashboardData(); }, 30000);
    const onVisibility = () => { if (document.visibilityState === "visible") void refreshDashboardData(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => { active = false; window.clearInterval(timer); document.removeEventListener("visibilitychange", onVisibility); };
  }, [authReady, signedInEmail, staffRole, resultsCompetitionId]);

  async function approveEligibilityCandidate(candidate: typeof eligibilityCandidates[number]) {
    if (!window.confirm(candidate.student_display_name + " — eligibility approve செய்யவா?")) return;
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", {
        body: { action: "review_registration", registration_id: candidate.id, decision: "approved", note: "Eligibility approved by admin." }
      });
      if (invokeError || data?.error) setError(invokeError?.message ?? data?.error ?? "Eligibility approval failed.");
      else {
        setEligibilityCandidates(current => current.filter(item => item.id !== candidate.id));
        setMessage(candidate.student_display_name + " eligibility approved. Pending list updated.");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Eligibility approval failed."); }
    finally { setBusy(false); }
  }

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await callAdmin("review_registration", {
      registration_id: reviewId.trim(), decision, note: reviewNote.trim()
    });
  }

  return <div className="panel admin-console-root">
    <p className="eyebrow">{t("adminWorkspace")}</p>
    <h2>{t("adminTitle")}</h2>
    <p>{t("adminIntro")} Access is never granted by a browser role setting.</p>
    {!supabaseConfigured || !supabase ? <span className="status-tag">{t("supabaseRequired")}</span> :
      !authReady ? <p>{t("checkingStaff")}</p> :
      !signedInEmail ? <>
        <h3>{t("firstSetup")}</h3>
        <form className="auth-form" onSubmit={bootstrapAdmin}>
          <label htmlFor="bootstrap-secret">{t("setupSecret")}</label>
          <input id="bootstrap-secret" type="password" required minLength={24} value={bootstrapSecret} onChange={e => setBootstrapSecret(e.target.value)} placeholder={t("secretPlaceholder")} />
          <label htmlFor="bootstrap-username">{t("adminUsername")}</label>
          <input id="bootstrap-username" required minLength={3} maxLength={32} value={bootstrapUsername} onChange={e => setBootstrapUsername(e.target.value.toLowerCase())} />
          <label htmlFor="bootstrap-password">{t("adminPassword")}</label>
          <input id="bootstrap-password" type="password" required minLength={12} value={bootstrapPassword} onChange={e => setBootstrapPassword(e.target.value)} />
          <button className="secondary" type="submit" disabled={authBusy}>{authBusy ? t("creating") : t("createFirst")}</button>
        </form>
        <hr />
        <h3>{t("staffLogin")}</h3>
        <form className="auth-form" onSubmit={sendStaffSignIn}>
          <label htmlFor="staff-signin-username">{t("username")}</label>
          <input id="staff-signin-username" autoComplete="username" required value={signInUsername} onChange={e => setSignInUsername(e.target.value.toLowerCase())} />
          <label htmlFor="staff-signin-password">{t("password")}</label>
          <input id="staff-signin-password" type="password" autoComplete="current-password" required value={signInPassword} onChange={e => setSignInPassword(e.target.value)} />
          <button className="primary" type="submit" disabled={authBusy}>{authBusy ? t("signingIn") : t("signIn")}</button>
        </form>
      </> : !staffRole ? <>
        <p>{t("signedInAs")} <strong>{signedInEmail}</strong>.</p>
        <span className="status-tag">{t("noRole")}</span>
        <p>{t("noStaffRoleHelp")}</p>
        <button className="secondary" type="button" onClick={staffSignOut}>{t("signOut")}</button>
      </> : <>
      <p>{t("signedInAs")} <strong>{signedInEmail}</strong> · <strong>{staffRole.replaceAll("_", " ")}</strong></p>
      <button className="secondary" type="button" onClick={staffSignOut}>{t("signOut")}</button>

      {(staffRole === "super_admin" || staffRole === "competition_admin") && <section className="admin-command-center">
        <div className="admin-command-heading"><div><p className="eyebrow">VATTAMS · CONTROL CENTER</p><h3>{staffRole === "super_admin" ? "Super Admin overview" : "Competition operations"}</h3><p className="form-note">Live workspace snapshot · Data refreshes when you load each module.</p></div><span className="admin-role-pill">{staffRole.replaceAll("_", " ")}</span></div>
        <div className="admin-metric-grid">
          <article className="admin-metric"><span>Registration enquiries</span><strong>{registrationLeadsLoaded ? registrationLeads.length : "—"}</strong><small>{registrationLeadsLoaded ? "Loaded records" : "Not loaded yet"}</small></article>
          <article className="admin-metric"><span>Payment reviews</span><strong>{pendingPaymentsLoaded ? pendingPayments.length : "—"}</strong><small>{pendingPaymentsLoaded ? "Awaiting review" : "Not loaded yet"}</small></article>
          <article className="admin-metric"><span>Eligibility queue</span><strong>{eligibilityLoaded ? eligibilityCandidates.length : "—"}</strong><small>{eligibilityLoaded ? "Paid candidates" : "Not loaded yet"}</small></article>
          <article className="admin-metric"><span>Approved participants</span><strong>{batchListLoaded ? approvedRegistrations.length : "—"}</strong><small>{batchListLoaded ? "Batch allocation list" : "Not loaded yet"}</small></article>
        </div>
        <div className="admin-quick-actions"><strong>Quick actions</strong><div className="hero-actions"><button className="secondary" type="button" disabled={busy} onClick={() => void loadRegistrationLeads()}>Enquiries</button><button className="secondary" type="button" disabled={busy} onClick={() => void loadPendingPayments()}>Payments</button><button className="secondary" type="button" disabled={busy} onClick={() => void loadEligibilityCandidates()}>Eligibility</button><button className="secondary" type="button" disabled={busy} onClick={() => void loadApprovedRegistrations()}>Batch list</button></div></div>
        <nav className="admin-module-nav" aria-label="Admin dashboard sections">
          <a href="#admin-workflow">Overview</a>
          <a href="#admin-reports">Reports</a>
          {staffRole === "super_admin" && <a href="#admin-audit">Activity log</a>}
          <a href="#admin-payments">Payments</a>
          <a href="#admin-halltickets">Hall tickets</a>
          <a href="#admin-exam">Exam control</a>
          <a href="#admin-results">Results</a>
        </nav>
        <div className="admin-workflow-readiness" id="admin-workflow">
          <div><strong>Workflow readiness</strong><small>Live status of the four core admin queues</small></div>
          <div className="admin-readiness-grid">
            {[{label:"Registration enquiries",loaded:registrationLeadsLoaded,count:registrationLeads.length},{label:"Payment verification",loaded:pendingPaymentsLoaded,count:pendingPayments.length},{label:"Eligibility review",loaded:eligibilityLoaded,count:eligibilityCandidates.length},{label:"Approved participants",loaded:batchListLoaded,count:approvedRegistrations.length}].map(item=><article className={item.loaded?"is-loaded":""} key={item.label}><span>{item.label}</span><strong>{item.loaded?item.count:"Pending load"}</strong><small>{item.loaded?"Data loaded successfully":"Use the quick action to load"}</small></article>)}
          </div>
          {(() => {
            const chartItems = [{label:"Registration enquiries",loaded:registrationLeadsLoaded,count:registrationLeads.length},{label:"Payment verification",loaded:pendingPaymentsLoaded,count:pendingPayments.length},{label:"Eligibility review",loaded:eligibilityLoaded,count:eligibilityCandidates.length},{label:"Approved participants",loaded:batchListLoaded,count:approvedRegistrations.length}];
            const loadedItems = chartItems.filter(item => item.loaded);
            const maxCount = Math.max(1, ...loadedItems.map(item => item.count));
            return <div className="admin-queue-chart">
              <div className="admin-queue-chart-heading"><strong>Current queue volume</strong><small>Live counts only · no historical trend is implied</small></div>
              {chartItems.map(item => <div className="admin-queue-row" key={item.label}>
                <div><span>{item.label}</span><strong>{item.loaded ? item.count : "—"}</strong></div>
                <div className="admin-queue-track"><i style={{width:item.loaded ? (item.count / maxCount * 100) + "%" : "0%"}} /></div>
              </div>)}
              <small className="admin-queue-footnote">{loadedItems.length} of 4 queues loaded · {loadedItems.reduce((sum,item)=>sum+item.count,0)} records across loaded queues</small>
            </div>;
          })()}
          <div className="admin-report-panel" id="admin-reports">
            <div className="admin-report-tools">
              <label>From date<input type="date" value={reportFrom} onChange={e=>setReportFrom(e.target.value)} /></label>
              <label>To date<input type="date" min={reportFrom || undefined} value={reportTo} onChange={e=>setReportTo(e.target.value)} /></label>
              <button type="button" className="secondary" onClick={()=>{setReportFrom("");setReportTo("");}}>Clear dates</button>
              <button type="button" className="primary" onClick={exportAdminReport} disabled={!registrationLeadsLoaded&&!pendingPaymentsLoaded&&!eligibilityLoaded&&!batchListLoaded}>Export CSV</button>
              <button type="button" className="secondary" onClick={printAdminReport}>Print / Save PDF</button>
            </div>
            <small className="admin-queue-footnote">Date filters apply to enquiries and payment reviews. Eligibility and approved-participant records are included as currently loaded.</small>
            <div className="admin-queue-chart-heading"><strong>{staffRole === "super_admin" ? "Super Admin · Management report" : "Competition Admin · Operations report"}</strong><small>Calculated from modules loaded in this session</small></div>
            {reportGeneratedAt && <small className="admin-report-generated">Generated: {reportGeneratedAt}</small>}
            <small className="admin-report-period">Report period: {reportFrom || reportTo ? (reportFrom || "Start") + " to " + (reportTo || "Present") : "All available dates"} · Loaded records only</small>
            <small className="admin-report-period">Admin role: {staffRole === "super_admin" ? "Super Admin" : "Competition Admin"} · VATTAMS International Abacus Championship 2027 · 14 February 2027 · India</small>
            <small className="admin-report-count">Records included: {reportRecordCount}</small>
            <small className="admin-report-count">Loaded modules: {reportLoadedModules}</small>
            {staffRole === "super_admin" ? <div className="admin-report-grid">
              <article><span>Submitted payment amount</span><strong>{pendingPaymentsLoaded ? "₹" + filteredReportPayments.reduce((sum,p)=>sum+(Number(p.amount_inr)||0),0).toLocaleString("en-IN") : "—"}</strong><small>{pendingPaymentsLoaded ? "Amount in the payment review queue" : "Load payment reviews first"}</small></article>
              <article><span>Registration enquiry statuses</span><strong>{registrationLeadsLoaded ? new Set(filteredReportLeads.map(x=>x.status)).size : "—"}</strong><small>{registrationLeadsLoaded ? "Distinct statuses in loaded enquiries" : "Load enquiries first"}</small></article>
              <article><span>Queues with data</span><strong>{[registrationLeadsLoaded,pendingPaymentsLoaded,eligibilityLoaded,batchListLoaded].filter(Boolean).length}/4</strong><small>Session data readiness</small></article>
            </div> : <div className="admin-report-grid">
              <article><span>Eligible review outcomes</span><strong>{eligibilityLoaded ? new Set(eligibilityCandidates.map(x=>x.eligibility_status)).size : "—"}</strong><small>{eligibilityLoaded ? "Distinct eligibility statuses in queue" : "Load eligibility review first"}</small></article>
              <article><span>Participants assigned to batches</span><strong>{batchListLoaded ? approvedRegistrations.filter(x=>x.batch_no !== null && x.batch_no !== undefined).length : "—"}</strong><small>{batchListLoaded ? "From approved participant list" : "Load approved participants first"}</small></article>
              <article><span>Unassigned approved participants</span><strong>{batchListLoaded ? approvedRegistrations.filter(x=>x.batch_no === null || x.batch_no === undefined).length : "—"}</strong><small>{batchListLoaded ? "Awaiting batch allocation" : "Load approved participants first"}</small></article>
            </div>}
          </div>
          {staffRole === "super_admin" && <section className="admin-audit-panel" id="admin-audit">
            <div className="admin-queue-chart-heading"><strong>Admin activity audit log</strong><small>Latest 50 events · sensitive metadata hidden</small></div>
            <button type="button" className="secondary" onClick={loadAuditEvents} disabled={busy}>{busy ? "Loading…" : auditEventsLoaded ? "Refresh activity log" : "Load activity log"}</button>
            {auditEventsLoaded ? auditEvents.length ? <div className="admin-audit-list">{auditEvents.map(item => <article key={item.id}>
              <div><strong>{item.action.replaceAll("_"," ")}</strong><small>{item.entity_type}{item.entity_id ? " · " + item.entity_id.slice(0,12) : ""}</small></div>
              <div><span>{new Date(item.created_at).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"})} IST</span><small>{item.actor_kind} · {item.actor_user_id ? item.actor_user_id.slice(0,8) : "System"}</small></div>
            </article>)}</div> : <p className="form-note">No activity events are available yet.</p> : <p className="form-note">Load the log to view recent staff actions. Access is restricted to Super Admin.</p>}
          </section>}
          <section className="admin-payment-reconciliation" id="admin-payments">
            <div className="admin-queue-chart-heading"><strong>Payment reconciliation</strong><small>₹399 pre-booking + ₹799 balance = ₹1,198 total</small></div>
            <button type="button" className="secondary" onClick={loadPaymentReconciliation} disabled={busy}>{busy ? "Checking…" : paymentReconciliation ? "Refresh reconciliation" : "Run reconciliation"}</button>
            {paymentReconciliation ? <>
              <div className="admin-payment-grid">
                <article><span>Pre-booking verified</span><strong>{paymentReconciliation.prebooking.verifiedCount} · ₹{paymentReconciliation.prebooking.verifiedAmount.toLocaleString("en-IN")}</strong><small>Pending {paymentReconciliation.prebooking.pendingCount} · Rejected {paymentReconciliation.prebooking.rejectedCount}</small></article>
                <article><span>Balance verified</span><strong>{paymentReconciliation.balance.verifiedCount} · ₹{paymentReconciliation.balance.verifiedAmount.toLocaleString("en-IN")}</strong><small>Pending {paymentReconciliation.balance.pendingCount} · Rejected {paymentReconciliation.balance.rejectedCount}</small></article>
                <article><span>Fully paid registrations</span><strong>{paymentReconciliation.fullyPaidCount}</strong><small>Both stages verified</small></article>
                <article><span>Balance outstanding</span><strong>{paymentReconciliation.balanceDueCount} · ₹{paymentReconciliation.outstandingBalanceInr.toLocaleString("en-IN")}</strong><small>Pre-booking verified, balance not verified</small></article>
                <article><span>Total verified collection</span><strong>₹{paymentReconciliation.verifiedTotalInr.toLocaleString("en-IN")}</strong><small>Expected for pre-booking cohort: ₹{paymentReconciliation.expectedTotalInr.toLocaleString("en-IN")}</small></article>
                <article><span>Reconciliation exceptions</span><strong>{paymentReconciliation.duplicateReferenceGroups + paymentReconciliation.amountMismatchCount}</strong><small>Duplicate references {paymentReconciliation.duplicateReferenceGroups} · Amount mismatches {paymentReconciliation.amountMismatchCount}</small></article>
              </div>
              <small className="form-note">Checked {new Date(paymentReconciliation.reconciledAt).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"})} IST · {paymentReconciliation.paymentRecordCount} payment records · {paymentReconciliation.scope}</small>
            </> : <p className="form-note">Run reconciliation to compare verified payments, outstanding balances and duplicate/mismatched references. Only aggregate figures are shown here.</p>}
          </section>
          <section className="admin-hall-ticket-panel" id="admin-halltickets">
            <div className="admin-queue-chart-heading"><strong>Hall tickets & attendance control</strong><small>Ticket release requires approved eligibility, confirmed registration, assigned batch and both verified payments</small></div>
            <div className="admin-hall-actions">
              <button type="button" className="secondary" onClick={loadHallTicketCandidates} disabled={busy}>{busy ? "Loading…" : hallTicketsLoaded ? "Refresh ticket list" : "Load eligible participants"}</button>
              <button type="button" className="primary" onClick={issueHallTickets} disabled={busy || !hallTicketsLoaded || !hallTicketCandidates.some(item => !item.ticket_number)}>Issue all eligible hall tickets</button>
              <button type="button" className="secondary" onClick={loadAttendanceRecords} disabled={busy}>Refresh attendance</button>
            </div>
            {hallTicketsLoaded ? hallTicketCandidates.length ? <div className="admin-hall-list">{hallTicketCandidates.map(item=><article key={item.registration_id}>
              <div><strong>{item.student_display_name}</strong><small>{item.public_registration_id || "Registration"} · {item.age_group_label} · Batch {item.batch_no}</small></div>
              <div><strong>{item.ticket_number || "Not issued"}</strong><small>{item.attendance_status ? "Present · " + new Date(item.checked_in_at || "").toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}) : item.ticket_number ? "Not checked in" : "Awaiting issue"}</small></div>
            </article>)}</div> : <p className="form-note">No fully paid, approved, batch-assigned participants are ready for hall ticket issue.</p> : <p className="form-note">Load the eligible participant list first.</p>}
            <div className="admin-checkin-box">
              <strong>Ticket check-in</strong>
              <input value={ticketNumberInput} onChange={e=>setTicketNumberInput(e.target.value.toUpperCase())} placeholder="Scan or enter VATTAMS-R2 ticket number" autoComplete="off" />
              <button type="button" className="primary" onClick={checkInHallTicket} disabled={busy || !ticketNumberInput.trim()}>Verify & mark present</button>
              {checkInResult && <p className="form-success">{checkInResult.student_display_name} · {checkInResult.age_group_label} · Batch {checkInResult.batch_no} · {checkInResult.already_checked_in ? "Already present" : "Present"}</p>}
            </div>
            {attendanceLoaded && <div className="admin-hall-attendance"><strong>Attendance records · {attendanceRecords.length}</strong>{attendanceRecords.slice(0,100).map((item,index)=><div key={item.public_registration_id || index}><span>{item.student_display_name} · {item.age_group_label} · Batch {item.batch_no}</span><small>{new Date(item.checked_in_at).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"})} · {item.checkin_method}</small></div>)}</div>}
          </section>
          <section className="admin-exam-control-panel" id="admin-exam">
            <div className="admin-queue-chart-heading"><strong>Live exam control room</strong><small>Server heartbeat and deadline monitoring · no question or answer data</small></div>
            <button type="button" className="secondary" onClick={loadExamControlRoom} disabled={busy}>{busy ? "Refreshing…" : examControlRoom ? "Refresh live sessions" : "Load live sessions"}</button>
            {examControlRoom ? <>
              <div className="admin-exam-control-metrics">
                <article><span>Active attempts</span><strong>{examControlRoom.active_count}</strong></article>
                <article><span>Stale heartbeat alerts</span><strong>{examControlRoom.stale_heartbeat_count}</strong></article>
                <article><span>Loaded sessions</span><strong>{examControlRoom.sessions.length}</strong></article>
              </div>
              {examControlRoom.sessions.length ? <div className="admin-exam-session-list">{examControlRoom.sessions.map(item=><article key={item.attempt_id}>
                <div><strong>{item.student_display_name}</strong><small>{item.public_registration_id || "Registration"} · {item.age_group_label} · Batch {item.batch_no ?? "—"}</small></div>
                <div><span className={item.stale_heartbeat ? "session-stale" : ""}>{item.status.replaceAll("_"," ")}</span><small>{item.status === "in_progress" ? item.heartbeat_age_seconds === null ? "Heartbeat unavailable" : "Last heartbeat " + item.heartbeat_age_seconds + "s ago" : "Started " + (item.started_at ? new Date(item.started_at).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Kolkata"}) : "—")}</small></div>
                <small>{item.seconds_until_deadline === null ? "Deadline unavailable" : item.seconds_until_deadline > 0 ? Math.floor(item.seconds_until_deadline/60) + "m remaining" : "Deadline reached"}</small>
              </article>)}</div> : <p className="form-note">No exam sessions have been started yet.</p>}
              <small className="form-note">Updated {new Date(examControlRoom.loaded_at).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"})} IST · {examControlRoom.scope}</small>
            </> : <p className="form-note">Load to monitor active sessions, last heartbeat and server deadline status.</p>}
          </section>
          <section className="admin-results-panel" id="admin-results">
            <div className="admin-queue-chart-heading"><strong>Results moderation & age-wise ranking</strong><small>Server-scored records only · official answer keys remain private</small></div>
            <div className="admin-results-actions">
              <button type="button" className="secondary" onClick={loadResultCandidates} disabled={busy}>{busy ? "Loading…" : resultCandidatesLoaded ? "Refresh results" : "Load scored results"}</button>
              <button type="button" className="primary" onClick={publishApprovedResults} disabled={busy || !resultCandidatesLoaded || !resultCandidates.some(item => ["approved","corrected"].includes(item.result_status ?? ""))}>Publish approved results & calculate ranks</button>
            </div>
            {resultCandidatesLoaded ? resultCandidates.length ? <div className="admin-results-list">{resultCandidates.map(item => <article key={item.attempt_id}>
              <div className="admin-result-person"><strong>{item.student_display_name}</strong><small>{item.public_registration_id || "Registration pending"} · {item.age_group_label}</small><small>Exam score: {item.score} · Submitted: {item.submitted_at ? new Date(item.submitted_at).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}) : "—"}</small></div>
              <div className="admin-result-status"><span>{item.result_status ?? "Awaiting review"}</span>{item.published_at ? <small>Published · Rank {item.rank_position ?? "—"}</small> : <small>Not published</small>}</div>
              <div className="admin-result-controls">
                {item.published_at && ["approved","corrected"].includes(item.result_status ?? "") && item.publication_id && <button type="button" className="primary" disabled={busy || certificateBusyId === item.publication_id} onClick={()=>void issueResultCertificate(item)}>{certificateBusyId === item.publication_id ? "Issuing certificate…" : "Issue PDF + QR certificate"}</button>}
                <button type="button" className="secondary" disabled={busy || item.result_status === "revoked"} onClick={()=>moderateResult(item,"approve")}>Approve</button>
                <button type="button" className="secondary" disabled={busy || item.result_status === "revoked"} onClick={()=>moderateResult(item,"withhold")}>Withhold</button>
                <button type="button" className="secondary" disabled={busy || item.result_status === "revoked"} onClick={()=>moderateResult(item,"correct")}>Correct</button>
                <button type="button" className="secondary" disabled={busy || item.result_status === "revoked"} onClick={()=>moderateResult(item,"revoke")}>Revoke</button>
              </div>
            </article>)}</div> : <p className="form-note">No scored, eligible exam attempts are ready for moderation yet. Results will appear here after the competition exam is completed and server scoring finishes.</p> : <p className="form-note">Load the queue to review completed exam scores. Only Competition Admin and Super Admin can change results or publish ranks.</p>}
            <p className="form-note">Ranking uses competition rank within each age group: tied scores share the same rank (1, 1, 3). Corrected or revoked results invalidate existing certificates; new certificate issuance is a separate release step.</p>
          </section>
        </div>
      </section>}

      {staffRole === "support" && <section className="admin-command-center admin-support-checkin">
        <div className="admin-command-heading"><div><p className="eyebrow">VATTAMS · EVENT OPERATIONS</p><h3>Attendance check-in desk</h3><p className="form-note">Support staff can validate hall ticket numbers and record attendance only.</p></div><span className="admin-role-pill">Support</span></div>
        <div className="admin-checkin-box"><strong>Ticket check-in</strong><input value={ticketNumberInput} onChange={e=>setTicketNumberInput(e.target.value.toUpperCase())} placeholder="Scan or enter ticket number" autoComplete="off"/><button type="button" className="primary" onClick={checkInHallTicket} disabled={busy || !ticketNumberInput.trim()}>Verify & mark present</button>{checkInResult && <p className="form-success">{checkInResult.student_display_name} · {checkInResult.age_group_label} · Batch {checkInResult.batch_no} · {checkInResult.already_checked_in ? "Already present" : "Present"}</p>}</div>
        <button type="button" className="secondary" onClick={loadAttendanceRecords} disabled={busy}>Load attendance list</button>
        {attendanceLoaded && <div className="admin-hall-attendance"><strong>Attendance records · {attendanceRecords.length}</strong>{attendanceRecords.slice(0,100).map((item,index)=><div key={item.public_registration_id || index}><span>{item.student_display_name} · {item.age_group_label} · Batch {item.batch_no}</span><small>{new Date(item.checked_in_at).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"})}</small></div>)}</div>}
      </section>}
      {staffRole === "account_creator" && <form className="auth-form" onSubmit={submitPendingAccount}>
        <h3>{t("accountCreator")}</h3>
        <label htmlFor="pending-username">{t("username")}</label>
        <input id="pending-username" required minLength={3} maxLength={32} pattern="[a-zA-Z0-9][a-zA-Z0-9._-]{2,31}" value={pendingUsername} onChange={e => setPendingUsername(e.target.value.toLowerCase())} />
        <label htmlFor="pending-type">{t("accountType")}</label>
        <select id="pending-type" value={pendingType} onChange={e => setPendingType(e.target.value)}><option value="participant">{t("participant")}</option><option value="staff">{t("staff")}</option></select>
        <label htmlFor="pending-phone">{t("recipientWhatsapp")}</label>
        <input id="pending-phone" required value={pendingPhone} onChange={e => setPendingPhone(e.target.value)} placeholder="+91 9XXXXXXXXX" />
        <button className="primary" type="submit" disabled={busy}>{busy ? t("submitting") : t("submitForApproval")}</button>
        <p className="form-note">{t("noLoginUntilApproval")}</p>
      </form>}
      {staffRole === "super_admin" && <div className="super-admin-suite">
      <section className="auth-form">
        <h3>{t("allAccounts")}</h3>
        <p className="form-note">Only Super Admin can view the complete account directory.</p>
        <button className="secondary" type="button" disabled={busy} onClick={loadUserAccounts}>{busy ? t("loading") : t("viewAccounts")}</button>
        {userAccounts.length > 0 ? userAccounts.map(item => <article className="info-card" key={item.user_id}>
          <strong>{item.display_name || item.username}</strong>
          <p>{t("username")}: <code>{item.username}</code> · {item.account_type.replaceAll("_", " ")} · {item.is_active ? t("active") : t("inactive")}</p>
          <label htmlFor={`account-name-${item.user_id}`}>{t("userFullName")}</label>
          <input id={`account-name-${item.user_id}`} value={contactNames[item.user_id] ?? item.display_name ?? item.username} onChange={e => setContactNames(current => ({ ...current, [item.user_id]: e.target.value }))} placeholder={t("fullNamePlaceholder")} />
          <label htmlFor={`account-phone-${item.user_id}`}>{t("whatsapp")}</label>
          <input id={`account-phone-${item.user_id}`} inputMode="tel" value={contactPhones[item.user_id] ?? item.whatsapp_phone ?? ""} onChange={e => setContactPhones(current => ({ ...current, [item.user_id]: e.target.value }))} placeholder="+91 9XXXXXXXXX" />
          <button className="secondary" type="button" disabled={busy || !(contactPhones[item.user_id] ?? item.whatsapp_phone ?? "").trim() || (contactNames[item.user_id] ?? item.display_name ?? item.username).trim().length < 2} onClick={() => void manageUserAccount("save_account_contact", item, contactPhones[item.user_id] ?? item.whatsapp_phone ?? "")}>{t("saveContact")}</button>
          <small>Created: {item.created_at ? new Date(item.created_at).toLocaleString() : "Date unavailable"}</small>
          <div className="hero-actions">
            <button className="secondary" type="button" disabled={busy} onClick={() => void manageUserAccount("set_account_active", item)}>{item.is_active ? t("deactivate") : t("activate")}</button>
            <button className="primary" type="button" disabled={busy || !item.is_active} onClick={() => void manageUserAccount("reset_account_password", item)}>{t("resetPassword")}</button>
          </div>
        </article>) : <p className="form-note">Tap “View / Refresh all user accounts” to load the account list.</p>}
        {temporaryCredential && <div className="notice"><strong>{t("temporaryPassword")}</strong><p><code>{temporaryCredential}</code></p><div className="hero-actions"><button className="secondary" type="button" onClick={() => void navigator.clipboard.writeText(temporaryCredential)}>{t("copyPassword")}</button>{whatsappLink && <a className="primary" href={whatsappLink} target="_blank" rel="noreferrer">{t("sendWhatsapp")} →</a>}</div><p className="form-note">WhatsApp opens with the username and new temporary password. Review and tap Send. This password is shown only once.</p></div>}
      </section>
      <section className="auth-form">
        <h3>{t("pendingApprovals")}</h3>
        <button className="secondary" type="button" onClick={loadPendingAccounts}>{t("refreshPending")}</button>
        {pendingAccounts.map(item => <article className="info-card" key={item.id}>
          <strong>{item.username}</strong><p>{item.account_type} · WhatsApp {item.whatsapp_phone}</p>
          <button className="primary" type="button" disabled={busy} onClick={() => approvePending(item.id)}>{t("approveGenerate")}</button>
          <button className="secondary" type="button" disabled={busy} onClick={() => rejectPending(item.id)}>{t("reject")}</button>
        </article>)}
        {whatsappLink && <p><a href={whatsappLink} target="_blank" rel="noreferrer">Open WhatsApp credential message →</a></p>}
      </section>

      <form className="auth-form" onSubmit={async e => {
        e.preventDefault();
        if (!supabase) return;
        setBusy(true); setError(""); setMessage(""); setWhatsappLink(""); setCreatedCredential(null);
        const { data, error: invokeError } = await supabase.functions.invoke("abacus-admin-workflow", { body: { action: "create_account", display_name: newDisplayName.trim(), whatsapp_phone: newWhatsappPhone.trim(), account_type: newAccountType, contact_email: newContactEmail.trim().toLowerCase(), practice_age_group_id: newAccountType === "student" ? newPracticeAgeGroupId : null } });
        setBusy(false);
        if (invokeError) setError(invokeError.message);
        else if (data?.error) setError(data.error);
        else {
          const result = data.result;
          setCreatedCredential({ name: result.display_name, username: result.username, password: result.temporary_password, whatsappLink: result.whatsapp_link });
          setWhatsappLink(result.whatsapp_link ?? "");
          setMessage("Account created. Copy the credentials and send the prepared WhatsApp message.");
          setNewDisplayName(""); setNewWhatsappPhone(""); setNewContactEmail("");
          await loadUserAccounts();
        }
      }}>
        <h3>{t("createAccount")}</h3>
        <label htmlFor="new-account-name">{t("fullName")}</label>
        <input id="new-account-name" required minLength={2} maxLength={100} value={newDisplayName} onChange={e => setNewDisplayName(e.target.value)} placeholder={t("fullNamePlaceholder")} />
        <label htmlFor="new-account-phone">{t("whatsapp")}</label>
        <input id="new-account-phone" required inputMode="tel" value={newWhatsappPhone} onChange={e => setNewWhatsappPhone(e.target.value)} placeholder="+91 9XXXXXXXXX" />
        {newAccountType === "guardian" && <><label htmlFor="new-account-contact-email">Guardian contact email (for consent matching)</label><input id="new-account-contact-email" type="email" required value={newContactEmail} onChange={e => setNewContactEmail(e.target.value)} placeholder="guardian@example.com" /></>}
        <label htmlFor="new-account-type">{t("accountType")}</label>
        <p className="form-note">Competition Participant accounts are created automatically after Guardian pre-booking approval. Paid Practice students use a separate account and age group.</p>
        <select id="new-account-type" value={newAccountType} onChange={e => setNewAccountType(e.target.value)}>
          <option value="guardian">{t("adminGuardian")}</option><option value="student">Paid Practice Student</option><option value="staff">{t("staff")}</option><option value="competition_admin">{t("adminCompetitionAdmin")}</option><option value="reviewer">{t("adminReviewer")}</option><option value="support">{t("adminSupport")}</option>
        </select>
        {newAccountType === "student" && <><label htmlFor="new-practice-age-group">Paid Practice age group</label><select id="new-practice-age-group" value={newPracticeAgeGroupId} onChange={e => setNewPracticeAgeGroupId(e.target.value)}><option value="56fac3dd-ed53-46cf-b3cb-551902476d0b">Up to age 8</option><option value="7b1794e5-0219-491f-ab3f-735622285cd3">Ages 9–12</option><option value="1173070f-8d56-417f-8350-110787c30f5c">Ages 13–15</option><option value="ca8e88c0-c459-4316-894a-e7b03fe6fb85">Ages 16+</option></select></>}
        <button className="primary" type="submit" disabled={busy}>{busy ? t("creating") : t("generateCredentials")}</button>
        <p className="form-note">Username is derived from the full name. A secure temporary password is generated on the server.</p>
      </form>
      {createdCredential && <section className="notice">
        <strong>{t("newCredentials")}</strong>
        <p>{t("adminNameLabel")} {createdCredential.name}</p><p>{t("adminUsernameLabel")} <code>{createdCredential.username}</code></p><p>{t("adminPasswordLabel")} <code>{createdCredential.password}</code></p>
        <div className="hero-actions">
          <button className="secondary" type="button" onClick={() => void navigator.clipboard.writeText(`Name: ${createdCredential.name}\\nUsername: ${createdCredential.username}\\nPassword: ${createdCredential.password}\\nLogin: https://abacus.vattams.net/account`)}>{t("copyAllDetails")}</button>
          {createdCredential.whatsappLink && <a className="primary" href={createdCredential.whatsappLink} target="_blank" rel="noreferrer">Send via WhatsApp →</a>}
        </div>
        <p className="form-note">WhatsApp opens with the complete message. Review it and tap Send. Credentials are shown once; save or send them before leaving this page.</p>
      </section>}
      <hr />
      </div>}
      {staffRole !== "account_creator" && <>
      <form className="auth-form" onSubmit={saveConfiguration}>
        <h3>{t("configuration")}</h3>
        <label htmlFor="admin-competition-id">Existing competition ID (leave blank to create)</label>
        <input id="admin-competition-id" value={competitionId} onChange={e => setCompetitionId(e.target.value)} placeholder={t("adminCompetitionUuid")} />
        <label htmlFor="admin-slug">{t("competitionSlug")}</label>
        <input id="admin-slug" required maxLength={100} value={slug} onChange={e => setSlug(e.target.value)} />
        <label htmlFor="admin-title">{t("competitionTitleLabel")}</label>
        <input id="admin-title" required maxLength={160} value={title} onChange={e => setTitle(e.target.value)} />
        <label htmlFor="admin-description">{t("descriptionLabel")}</label>
        <textarea id="admin-description" value={description} onChange={e => setDescription(e.target.value)} />
        <label htmlFor="admin-rules">{t("rulesVersionLabel")}</label>
        <input id="admin-rules" required value={rulesVersion} onChange={e => setRulesVersion(e.target.value)} />
        <label htmlFor="admin-cutoff">{t("ageCutoffLabel")}</label>
        <input id="admin-cutoff" type="date" required value={ageCutoff} onChange={e => setAgeCutoff(e.target.value)} />
        <label htmlFor="admin-opens">{t("registrationOpensLabel")}</label>
        <input id="admin-opens" type="datetime-local" value={registrationOpens} onChange={e => setRegistrationOpens(e.target.value)} />
        <label htmlFor="admin-closes">{t("registrationClosesLabel")}</label>
        <input id="admin-closes" type="datetime-local" value={registrationCloses} onChange={e => setRegistrationCloses(e.target.value)} />
        <label htmlFor="admin-starts">{t("competitionStartsLabel")}</label>
        <input id="admin-starts" type="datetime-local" value={startsAt} onChange={e => setStartsAt(e.target.value)} />
        <label htmlFor="admin-ends">{t("competitionEndsLabel")}</label>
        <input id="admin-ends" type="datetime-local" value={endsAt} onChange={e => setEndsAt(e.target.value)} />
        <label htmlFor="admin-duration">{t("durationLabel")}</label>
        <input id="admin-duration" type="number" min="60" max="14400" required value={duration} onChange={e => setDuration(e.target.value)} />
        <label htmlFor="admin-age-groups">{t("ageGroupsLabel")}</label>
        <textarea id="admin-age-groups" rows={8} required value={ageGroupsJson} onChange={e => setAgeGroupsJson(e.target.value)} />
        <p className="form-note">{t("adminDraftAgeBand")}</p>
        <button className="primary" type="submit" disabled={busy}>{busy ? t("adminSavingSecure") : t("saveDraft")}</button>
      </form>
      <hr />
      <section className="auth-form">
        <h3>{t("batchAllocation")}</h3>
        <button className="secondary" type="button" onClick={loadApprovedRegistrations} disabled={busy}>{busy ? t("batchLoading") : t("loadStudents")}</button>
        {batchListLoaded && approvedRegistrations.length > 0 && <>
          <label htmlFor="approved-registration-select">{t("chooseStudent")}</label>
          <select id="approved-registration-select" value={selectedRegistrationId} onChange={e => setSelectedRegistrationId(e.target.value)}>
            {approvedRegistrations.map(student => <option key={student.id} value={student.id}>{student.student_display_name} · {student.age_group?.label ?? t("ageGroupPending")} · {student.batch_no ? t("batchLabel") + " " + student.batch_no : t("notAssigned")}</option>)}
          </select>
          <label htmlFor="batch-number">{t("batchLabel")}</label>
          <select id="batch-number" value={batchNo} onChange={e => setBatchNo(e.target.value)}>
            <option value="1">Batch 1 · 10:30 AM</option><option value="2">Batch 2 · 12:30 PM</option><option value="3">Batch 3 · 3:30 PM</option><option value="4">Batch 4 · 4:30 PM</option><option value="5">Batch 5 · 5:30 PM</option><option value="6">Batch 6 · 6:30 PM</option>
          </select>
          <button className="primary" type="button" disabled={busy || !selectedRegistrationId} onClick={async () => {
            await callAdmin("assign_registration_batch", { registration_id: selectedRegistrationId, batch_no: Number(batchNo) });
            await loadApprovedRegistrations();
          }}>{busy ? "Saving…" : t("saveBatch")}</button>
        </>}
        {batchListLoaded && approvedRegistrations.length === 0 && <p className="form-note">{t("noBatchStudents")}</p>}
      </section>
      <hr />
      <section className="auth-form">
        <h3>{t("enquiries")}</h3>
        <p className="form-note">{t("enquiryIntro")}</p>
        <button className="secondary" type="button" onClick={loadRegistrationLeads} disabled={busy}>{busy ? t("loading") : t("loadEnquiries")}</button>
        {registrationLeadsLoaded && registrationLeads.length === 0 && <p className="form-note">{t("noEnquiries")}</p>}
        {registrationLeads.map(lead => <article className="info-card" key={lead.id}>
          <h3>{lead.full_name} · {t("age")} {lead.age_years}</h3>
          <p><strong>{t("mobileLabel")}:</strong> <a href={"tel:" + lead.mobile_number}>{lead.mobile_number}</a></p>
          <p><strong>{t("emailLabel")}:</strong> <a href={"mailto:" + lead.email}>{lead.email}</a></p>
          <p><strong>{t("receivedLabel")}:</strong> {new Date(lead.created_at).toLocaleString()}</p>
          <span className="status-tag">{lead.status}</span>
        </article>)}
      </section>
      <hr />
      {(staffRole === "super_admin" || staffRole === "competition_admin") && <section className="auth-form">
        <h3>{t("upiReview")}</h3>
        <p className="form-note">{t("verifyBankNote")}</p>
        <button className="secondary" type="button" onClick={loadPendingPayments} disabled={busy}>{busy ? t("loading") : t("loadPayments")}</button>
        {pendingPaymentsLoaded && pendingPayments.length === 0 && <p className="form-note">{t("noPayments")}</p>}
        {paymentWhatsappLink && <p><a className="primary" href={paymentWhatsappLink} target="_blank" rel="noopener noreferrer">Send new Participant login details to Guardian on WhatsApp</a></p>}
        {pendingPayments.map(payment => <article className="info-card" key={payment.id}>
          <h3>{payment.registrations?.student_display_name ?? t("participant")} · ₹{payment.amount_inr}</h3>
          <p>{payment.payment_stage === "prebooking" ? t("prebooking") : t("balance")} · {t("upiReference")}: <code>{payment.provider_reference}</code></p>
          <p>{t("submittedLabel")}: {new Date(payment.submitted_at).toLocaleString()} · {t("registrationLabel")}: <code>{payment.registrations.public_registration_id}</code></p>
          <div className="hero-actions">
            <button className="primary" type="button" disabled={busy} onClick={() => void reviewPayment(payment.id, "verified")}>{t("verifyPayment")}</button>
            <button className="secondary" type="button" disabled={busy} onClick={() => void reviewPayment(payment.id, "rejected")}>{t("rejectPayment")}</button>
          </div>
        </article>)}
      </section>}
      {(staffRole === "super_admin" || staffRole === "competition_admin") && <section className="auth-form">
        <h3>Guardian identity verification · ஆவணச் சரிபார்ப்பு</h3>
        <p className="form-note">Only Super Admin / Competition Admin can open documents. Verify the original proof before approving eligibility.</p>
        <button className="secondary" type="button" onClick={loadIdentityDocuments} disabled={busy}>{busy ? "Loading…" : "Load identity documents"}</button>
        {identityDocumentsLoaded && identityDocuments.length === 0 && <p className="form-note">No identity documents submitted yet.</p>}
        {identityDocuments.map(doc => <article className="info-card" key={doc.registration_id}>
          <h3>{doc.registration.student_display_name}</h3>
          <p>Registration: <code>{doc.registration.public_registration_id}</code> · DOB: {doc.registration.date_of_birth}</p>
          <p>Type: {doc.document_kind.replaceAll("_"," ")} · {(doc.file_size_bytes/1024/1024).toFixed(2)} MB · {new Date(doc.submitted_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})}</p>
          <span className="status-tag">{doc.status}</span>
          {doc.signed_url ? <p><a href={doc.signed_url} target="_blank" rel="noopener noreferrer">Open private document (expires in 2 minutes)</a></p> : <p className="form-error">Secure preview link unavailable. Refresh the queue.</p>}
          {doc.status === "pending" && <div className="hero-actions">
            <button className="primary" type="button" disabled={busy} onClick={()=>void reviewIdentityDocument(doc.registration_id,"verified")}>Verify document</button>
            <button className="secondary" type="button" disabled={busy} onClick={()=>void reviewIdentityDocument(doc.registration_id,"rejected")}>Reject document</button>
          </div>}
          {doc.review_note && <p className="form-note">Review note: {doc.review_note}</p>}
        </article>)}
      </section>}
      <section className="auth-form">
        <h3>{t("eligibilityReview")}</h3>
        <p className="form-note">Verified payment செய்த candidates மட்டும் இங்கே வரும். Eligibility approve செய்ததும் இந்த பட்டியலில் இருந்து மறையும்.</p>
        <button className="secondary" type="button" onClick={loadEligibilityCandidates} disabled={busy}>{busy ? t("loading") : "Eligibility · Paid Candidates"}</button>
        {eligibilityLoaded && eligibilityCandidates.length === 0 && <p className="form-note">Eligibility approval pending candidates இல்லை.</p>}
        {eligibilityCandidates.length > 0 && <div className="eligibility-candidate-list">
          {eligibilityCandidates.map(candidate => <article className="info-card" key={candidate.id}>
            <h3>{candidate.student_display_name}</h3>
            <p>Registration: <code>{candidate.public_registration_id}</code></p>
            <p>DOB: {candidate.date_of_birth} · Batch: {candidate.batch_no ?? "Not assigned"}</p>
            <span className="status-tag">{candidate.eligibility_status?.replaceAll("_", " ") ?? "Pending"}</span>
            <button className="primary" type="button" disabled={busy} onClick={() => void approveEligibilityCandidate(candidate)}>Approve Eligibility</button>
          </article>)}
        </div>}
        <details>
          <summary>Manual eligibility review</summary>
          <form className="auth-form" onSubmit={submitReview}>
            <label htmlFor="admin-registration-id">{t("registrationId")}</label>
            <input id="admin-registration-id" required value={reviewId} onChange={e => setReviewId(e.target.value)} placeholder="VATTAMS-2027-PARTICIPANT-000001" />
            <label htmlFor="admin-decision">{t("decision")}</label>
            <select id="admin-decision" value={decision} onChange={e => setDecision(e.target.value as typeof decision)}>
              <option value="approved">{t("approveEligibility")}</option>
              <option value="rejected">{t("rejectEligibility")}</option>
              <option value="needs_information">{t("requestInfo")}</option>
            </select>
            <label htmlFor="admin-review-note">{t("reviewNote")}</label>
            <textarea id="admin-review-note" maxLength={1000} value={reviewNote} onChange={e => setReviewNote(e.target.value)} />
            <button className="primary" type="submit" disabled={busy}>{busy ? t("submitting") : t("submitDecision")}</button>
          </form>
        </details>
      </section>
      {(staffRole === "super_admin" || staffRole === "competition_admin") && <><AdminInsights />{staffRole === "super_admin" && <PaidPracticePaymentAdmin />}<PracticeVideoAdmin /></>}
      </>}

    </>}
    {message && <p role="status" className="form-success">{message}</p>}
    {error && <p role="alert" className="form-error">{error}</p>}
  </div>;
}



function PaidPracticeEnrollment() {
  const [status, setStatus] = useState<{active:boolean;expires_at?:string|null;pending:boolean;age_group_label?:string|null;latest_request?:{status:string;admin_note?:string|null}|null}>({active:false,pending:false});
  const [utr, setUtr] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const upiId = "venkatesan04051985-5@oksbi";
  const upiPaymentLink = "upi://pay?pa=venkatesan04051985-5@oksbi&pn=VATTAMS&am=299&cu=INR&tn=Paid%20Practice%2030%20days";
  async function load() {
    if (!supabase) return;
    const {data,error:invokeError}=await supabase.functions.invoke("abacus-exam-engine",{body:{action:"get_practice_only_status"}});
    if(invokeError||data?.error) throw new Error(data?.error??invokeError?.message??"Unable to load membership status");
    setStatus(data?.result??{active:false,pending:false});
  }
  useEffect(()=>{void load().catch(e=>setError(e instanceof Error?e.message:"Unable to load membership status"));},[]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!supabase||!utr.trim()) return;
    setBusy(true);setError("");setMessage("");
    try {
      const {data,error:invokeError}=await supabase.functions.invoke("abacus-exam-engine",{body:{action:"submit_practice_only_payment",utr_reference:utr.trim()}});
      if(invokeError||data?.error) throw new Error(data?.error??invokeError?.message??"Payment request failed");
      setMessage("Payment reference submitted. Membership will activate after admin approval.");
      setUtr("");
      await load();
    } catch(e){setError(e instanceof Error?e.message:"Unable to submit payment reference");}
    finally{setBusy(false);}
  }
  return <section className="info-card" style={{marginTop:16}}>
    <span className="card-number">PAID PRACTICE ONLY</span>
    <h3>₹299 / 30 days</h3>
    <p><strong>Selected level:</strong> {status.age_group_label ?? "Set by Admin"}</p>
    <p>Daily Practice + Single Practice · 160 questions per session · 30 minutes · maximum 5 sessions per day.</p>
    <p><strong>UPI ID:</strong> <code>{upiId}</code> <button className="secondary" type="button" onClick={()=>void navigator.clipboard?.writeText(upiId)}>Copy UPI ID</button></p>
    {!status.active&&<a className="primary" href={upiPaymentLink}>Pay ₹299 via UPI →</a>}
    {status.active ? <p className="form-success">Payment approved. Membership active until {status.expires_at ? new Date(status.expires_at).toLocaleDateString() : "expiry date unavailable"}. Start your Paid Practice session below.</p>
      : status.pending ? <p className="form-note">Payment reference submitted · Waiting for admin approval.</p>
      : <form className="auth-form" onSubmit={submit}>
        <label htmlFor="practice-only-utr">UPI transaction ID / UTR</label>
        <input id="practice-only-utr" value={utr} onChange={e=>setUtr(e.target.value)} minLength={6} maxLength={80} required placeholder="Enter payment reference" />
        <button className="primary" type="submit" disabled={busy||utr.trim().length<6}>{busy?"Submitting…":"Submit ₹299 payment reference"}</button>
      </form>}
    {message&&<p role="status" className="form-success">{message}</p>}
    {error&&<p role="alert" className="form-error">{error}</p>}
  </section>;
}

type PaidPracticeQuestion = { question_id:string; sequence_no:number; question:{question:string;options:string[]} };
type PaidPracticeSession = { attempt_id:string; session_id:string; session_no:number; practice_mode:"daily"|"single"; practice_date:string; status:string; score?:number|null; total_marks:number; remaining_seconds:number; daily_sessions_used:number; daily_session_limit:number; questions:PaidPracticeQuestion[]; saved_answers:Record<string,string> };

function PaidPracticeSessionCenter() {
  const [session,setSession]=useState<PaidPracticeSession|null>(null);
  const [mode,setMode]=useState<"daily"|"single">("daily");
  const [answers,setAnswers]=useState<Record<string,string>>({});
  const [currentIndex,setCurrentIndex]=useState(0);
  const [remainingSeconds,setRemainingSeconds]=useState<number|null>(null);
  const [result,setResult]=useState<{score:number;total_marks:number}|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [saveStatus,setSaveStatus]=useState("");
  const [timeoutTriggered,setTimeoutTriggered]=useState(false);

  async function call(action:string,extra:Record<string,unknown>={}) {
    if(!supabase) throw new Error("Student sign-in is required.");
    const {data,error:invokeError}=await supabase.functions.invoke("abacus-exam-engine",{body:{action,...extra}});
    if(invokeError||data?.error) throw new Error(data?.error??invokeError?.message??"Paid Practice request failed");
    return data?.result;
  }
  async function start() {
    setBusy(true);setError("");setResult(null);setSession(null);
    try {
      const value=await call("start_paid_practice_session",{mode});
      if(!value?.session_id||!Array.isArray(value.questions)||value.questions.length!==160) throw new Error("160-question practice session is not ready. Please contact the admin.");
      const next=value as PaidPracticeSession;
      setSession(next);setMode(next.practice_mode??mode);setAnswers(next.saved_answers??{});setCurrentIndex(0);
      setRemainingSeconds(Math.max(0,Number(next.remaining_seconds??1800)));
      setTimeoutTriggered(false);
      if(next.status==="submitted") setResult({score:Number(next.score??0),total_marks:Number(next.total_marks??160)});
    } catch(e){setError(e instanceof Error?e.message:"Unable to start Paid Practice.");}
    finally{setBusy(false);}
  }
  async function selectAnswer(questionId:string,option:string) {
    if(!session||result||busy||remainingSeconds===0)return;
    setAnswers(current=>({...current,[questionId]:option}));
    setBusy(true);setSaveStatus("Saving answer…");setError("");
    try {
      await call("save_paid_practice_response",{session_id:session.session_id,question_id:questionId,response:option});
      setSaveStatus("Answer saved");
    } catch(e){setSaveStatus("Answer not saved");setError(e instanceof Error?e.message:"Unable to save answer.");}
    finally{setBusy(false);}
  }
  async function submit(force=false) {
    if(!session||busy||result)return;
    if(!force&&remainingSeconds!==0&&!window.confirm("Submit this 160-question practice session now?"))return;
    setBusy(true);setError("");
    try {
      // Every selected answer is persisted immediately by selectAnswer().
      // Do not re-save here: after the server deadline, save_response correctly rejects writes.
      const value=await call("submit_paid_practice_session",{session_id:session.session_id});
      setResult({score:Number(value.score??0),total_marks:Number(value.total_marks??160)});
      setSaveStatus("Session submitted");
    } catch(e){setError(e instanceof Error?e.message:"Unable to submit practice.");}
    finally{setBusy(false);}
  }
  useEffect(()=>{
    if(!session||result||remainingSeconds===null||remainingSeconds<=0)return;
    const timer=window.setInterval(()=>setRemainingSeconds(v=>v===null?null:Math.max(0,v-1)),1000);
    return()=>window.clearInterval(timer);
  },[session?.session_id,result,remainingSeconds]);
  useEffect(()=>{
    if(!session||result||remainingSeconds!==0||timeoutTriggered||busy)return;
    setTimeoutTriggered(true);void submit(true);
  },[session?.session_id,result,remainingSeconds,timeoutTriggered,busy]);
  const answeredCount=session?session.questions.filter(q=>Boolean(answers[q.question_id])).length:0;
  const currentQuestion=session?.questions[currentIndex];
  const verticalRows=currentQuestion?getVerticalArithmeticRows(currentQuestion.question?.question??""):null;
  return <section className="info-card daily-practice-card">
    <span className="card-number">PAID PRACTICE · 160 QUESTIONS</span>
    <h3>Abacus Practice Session</h3>
    <p>160 questions · 30 minutes · 5 sessions maximum per day (shared across both modes).</p>
    {(!session || result) && <div className="practice-controls"><label htmlFor="paid-practice-mode">Practice mode</label><select id="paid-practice-mode" value={mode} onChange={e=>setMode(e.target.value as "daily"|"single")}><option value="daily">Daily Practice</option><option value="single">Single Practice</option></select></div>}
    {!session ? <button className="primary" type="button" disabled={busy} onClick={()=>void start()}>{busy?"Loading…":"Start / Resume Practice"}</button> : <>
      <p>{session.practice_mode==="single"?"Single Practice":"Daily Practice"} · {session.practice_date} · Session {session.session_no} of 5 · {session.daily_sessions_used}/5 used today</p>
      <div className="daily-answer-progress"><div><strong>Answered: {answeredCount}/160</strong><span>Remaining: {160-answeredCount}</span></div><div className="learning-progress-track"><i style={{width:(answeredCount/160*100)+"%"}}/></div></div>
      <button className="secondary practice-print-button" type="button" onClick={()=>window.print()}>Print all 160 questions / Save PDF</button>
      <div className="practice-print-sheet" aria-hidden="true">
        <header className="practice-print-header">
          <h1>VATTAMS · ABACUS PRACTICE</h1>
          <p>{session.practice_mode==="single"?"Single Practice":"Daily Practice"} · {session.practice_date} · 160 Questions</p>
          <p>· 30 Minutes</p>
          <div className="practice-print-student"><span>Student Name: __________________________</span><span>Level: __________________</span><span>Date: ______________</span></div>
          <p className="practice-print-instructions">Instructions: Solve each vertical sum. Write the final answer in the answer box.</p>
        </header>
        <div className="practice-print-grid">
          {session.questions.map((q,index)=>{
            const rows=getVerticalArithmeticRows(q.question?.question??"");
            return <article className="practice-print-question" key={q.question_id}>
              <strong>Q{index+1}</strong>
              {rows?<div className="vertical-arithmetic-question practice-print-vertical" aria-label={q.question.question}>
                {rows.map((row,rowIndex)=><div className="vertical-arithmetic-row" key={rowIndex}><span className="vertical-arithmetic-operator">{row.operator}</span><span>{row.value}</span></div>)}
                <div className="vertical-arithmetic-answer-line"/>
              </div>:<p>{q.question?.question}</p>}
              <div className="practice-print-options">{(q.question.options??[]).map((option,optionIndex)=><span key={optionIndex}>{String.fromCharCode(65+optionIndex)}. {option}</span>)}</div>
              <div className="practice-print-answer">Ans: __________________</div>
            </article>;
          })}
        </div>
      </div>
      {!result&&remainingSeconds!==null&&<p className="practice-timer" role="timer">Time remaining: {String(Math.floor(remainingSeconds/60)).padStart(2,"0")}:{String(remainingSeconds%60).padStart(2,"0")}</p>}
      {!result&&currentQuestion&&<article className="exam-question">
        <div className="daily-question-nav"><strong>Question {currentIndex+1} / 160</strong><span>{answeredCount} answered</span></div>
        {verticalRows?<div className="vertical-arithmetic-question" aria-label={currentQuestion.question.question}>{verticalRows.map((row,index)=><div className="vertical-arithmetic-row" key={index}><span className="vertical-arithmetic-operator">{row.operator}</span><span>{row.value}</span></div>)}<div className="vertical-arithmetic-answer-line" aria-hidden="true"/></div>:<p className="question-prompt">{currentQuestion.question.question}</p>}
        <fieldset className="exam-options" disabled={busy||remainingSeconds===0}>
          <legend>Choose your answer</legend>
          {(currentQuestion.question.options??[]).map((option,index)=><button key={index} type="button" className={"exam-option"+(answers[currentQuestion.question_id]===option?" selected":"")} aria-pressed={answers[currentQuestion.question_id]===option} onClick={()=>void selectAnswer(currentQuestion.question_id,option)}><span className="option-letter">{String.fromCharCode(65+index)}</span>{option}</button>)}
        </fieldset>
      </article>}
      {!result&&<div className="hero-actions"><button className="secondary" type="button" disabled={currentIndex===0||busy} onClick={()=>setCurrentIndex(v=>Math.max(0,v-1))}>Previous</button><button className="secondary" type="button" disabled={currentIndex>=159||busy} onClick={()=>setCurrentIndex(v=>Math.min(159,v+1))}>Next</button><button className="primary" type="button" disabled={busy} onClick={()=>void submit()}>{busy?"Saving…":"Submit session"}</button></div>}
      {result&&<section className="daily-practice-result"><h4>Practice completed</h4><p className="form-success">Score: {result.score}/{result.total_marks} · {Math.round(result.score/Math.max(1,result.total_marks)*100)}%</p><button className="primary" type="button" disabled={busy||session.daily_sessions_used>=5} onClick={()=>void start()}>{session.daily_sessions_used>=5?"Daily limit reached":"Start next session"}</button></section>}
      {saveStatus&&<p className="form-hint" role="status">{saveStatus}</p>}
    </>}
    {error&&<p role="alert" className="form-error">{error}</p>}
  </section>;
}

function PaidPracticePaymentAdmin() {
  type Item={id:string;student_name:string;guardian_name:string;email:string;phone:string;age_group_label:string;utr_reference:string;submitted_at:string};
  const [items,setItems]=useState<Item[]>([]);
  type RenewalItem={id:string;user_id:string;account_email:string;amount_inr:number;upi_id:string;utr_reference:string;submitted_at:string};
  const [renewals,setRenewals]=useState<RenewalItem[]>([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const [credentials,setCredentials]=useState<{username:string;temporary_password:string;contact_email:string}|null>(null);
  async function load(){
    if(!supabase)return;
    setBusy(true);setError("");
    try{
      const [registrationResponse,renewalResponse]=await Promise.all([
        supabase.functions.invoke("paid-practice-registration",{body:{action:"list"}}),
        supabase.functions.invoke("abacus-exam-engine",{body:{action:"admin_list_practice_only_payments"}})
      ]);
      if(registrationResponse.error||registrationResponse.data?.error)throw new Error(registrationResponse.data?.error??registrationResponse.error?.message??"Unable to load registrations");
      if(renewalResponse.error||renewalResponse.data?.error)throw new Error(renewalResponse.data?.error??renewalResponse.error?.message??"Unable to load renewal payments");
      setItems(Array.isArray(registrationResponse.data?.items)?registrationResponse.data.items:[]);
      setRenewals(Array.isArray(renewalResponse.data?.result)?renewalResponse.data.result:[]);
    }catch(e){setError(e instanceof Error?e.message:"Unable to load registrations");}
    finally{setBusy(false);}
  }
  useEffect(()=>{void load();},[]);
  async function review(id:string,decision:"approved"|"rejected"){
    if(!supabase)return;
    setBusy(true);setError("");setMessage("");setCredentials(null);
    try{
      const {data,error:invokeError}=await supabase.functions.invoke("paid-practice-registration",{body:{action:"review",request_id:id,decision}});
      if(invokeError||data?.error)throw new Error(data?.error??invokeError?.message??"Review failed");
      if(decision==="approved"&&data?.username&&data?.temporary_password)setCredentials({username:data.username,temporary_password:data.temporary_password,contact_email:data.contact_email??""});
      setMessage(decision==="approved"?"Payment approved. Student account created and 30-day access activated.":"Registration rejected.");
      await load();
    }catch(e){setError(e instanceof Error?e.message:"Review failed");}
    finally{setBusy(false);}
  }
  async function reviewRenewal(id:string,decision:"approved"|"rejected"){
    if(!supabase)return;
    setBusy(true);setError("");setMessage("");
    try{
      const {data,error:invokeError}=await supabase.functions.invoke("abacus-exam-engine",{body:{action:"admin_review_practice_only_payment",request_id:id,decision}});
      if(invokeError||data?.error)throw new Error(data?.error??invokeError?.message??"Renewal review failed");
      setMessage(decision==="approved"?"Renewal approved. 30-day Paid Practice access activated.":"Renewal payment rejected.");
      await load();
    }catch(e){setError(e instanceof Error?e.message:"Renewal review failed");}
    finally{setBusy(false);}
  }
  return <section className="admin-insights">
    <div className="admin-insights-head"><div><p className="eyebrow">PAID PRACTICE ONLY</p><h3>New registrations · ₹299</h3></div><button className="secondary" type="button" onClick={()=>void load()} disabled={busy}>Refresh</button></div>
    {busy&&<p className="form-note">Loading…</p>}
    {!busy&&items.length===0&&<p className="form-note">No pending Paid Practice registrations.</p>}
    {items.map(item=><article className="question-bank-item" key={item.id}>
      <strong>{item.student_name}</strong><p>Parent: {item.guardian_name} · {item.phone}</p>
      <p>{item.email} · {item.age_group_label}</p>
      <p>₹299 · UTR: <strong>{item.utr_reference}</strong></p>
      <small>{new Date(item.submitted_at).toLocaleString("en-IN")}</small>
      <div className="hero-actions"><button className="primary" type="button" disabled={busy} onClick={()=>void review(item.id,"approved")}>Verify & create account</button><button className="secondary" type="button" disabled={busy} onClick={()=>void review(item.id,"rejected")}>Reject</button></div>
    </article>)}
    <div className="admin-insights-head"><div><p className="eyebrow">MEMBERSHIP RENEWALS</p><h3>Pending ₹299 renewal payments</h3></div></div>
    {!busy&&renewals.length===0&&<p className="form-note">No pending renewal payments.</p>}
    {renewals.map(item=><article className="question-bank-item" key={item.id}>
      <strong>{item.account_email||item.user_id}</strong>
      <p>₹{item.amount_inr} · UPI: {item.upi_id}</p>
      <p>UTR: <strong>{item.utr_reference}</strong></p>
      <small>{new Date(item.submitted_at).toLocaleString("en-IN")}</small>
      <div className="hero-actions"><button className="primary" type="button" disabled={busy} onClick={()=>void reviewRenewal(item.id,"approved")}>Approve 30-day renewal</button><button className="secondary" type="button" disabled={busy} onClick={()=>void reviewRenewal(item.id,"rejected")}>Reject</button></div>
    </article>)}
    {credentials&&<article className="info-card"><h3>New student login credentials</h3><p>Username: <strong>{credentials.username}</strong></p><p>Temporary password: <strong>{credentials.temporary_password}</strong></p><p>Login: <a href="https://abacus.vattams.net/account">abacus.vattams.net/account</a></p><p>Share these details securely with the parent. Student must change the password at first login.</p><button className="secondary" type="button" onClick={()=>void navigator.clipboard?.writeText("Username: "+credentials.username+"\nTemporary password: "+credentials.temporary_password+"\nLogin: https://abacus.vattams.net/account")}>Copy credentials</button></article>}
    {message&&<p role="status" className="form-success">{message}</p>}
    {error&&<p role="alert" className="form-error">{error}</p>}
  </section>;
}

type PracticeVideo = { id: string; title: string; description: string; signed_url: string; is_published: boolean; file_size_bytes: number };
type PracticeProblem = { expression: string; answer: number };
type PracticeLevel = "starter" | "developing" | "challenge";

function createPracticeProblem(level: PracticeLevel): PracticeProblem {
  const config = level === "starter" ? { digits: 2, terms: 5 } : level === "developing" ? { digits: 3, terms: 7 } : { digits: 4, terms: 9 };
  const min = Math.pow(10, config.digits - 1), max = Math.pow(10, config.digits) - 1;
  const random = (low: number, high: number) => Math.floor(Math.random() * (high - low + 1)) + low;
  let total = random(min, max);
  const parts = [String(total)];
  for (let i = 1; i < config.terms; i++) {
    if (Math.random() < 0.42 && total > 1) {
      const value = random(1, Math.min(max, total - 1)); total -= value; parts.push("− " + value);
    } else {
      const value = random(min, max); total += value; parts.push("+ " + value);
    }
  }
  return { expression: parts.join("  "), answer: total };
}

function PracticeCenter() {
  const [level, setLevel] = useState<PracticeLevel>("starter");
  const [problem, setProblem] = useState<PracticeProblem>(() => createPracticeProblem("starter"));
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState({ correct: 0, attempted: 0 });
  const [videos, setVideos] = useState<PracticeVideo[]>([]);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState("");
  const [selectedVideoTopic, setSelectedVideoTopic] = useState("");
  const [questionNumber, setQuestionNumber] = useState(1);
  const [remainingSeconds, setRemainingSeconds] = useState(30 * 60);

  useEffect(() => {
    if (remainingSeconds <= 0) return;
    const timer = window.setInterval(() => setRemainingSeconds(value => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [remainingSeconds]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    setVideoLoading(true);
    (async () => {
      try {
        const { data: authState } = await supabase.auth.getSession();
        const accountType = authState.session?.user?.user_metadata?.account_type;
        // This endpoint is for Participants and the two competition admins only.
        // Other staff roles and signed-out visitors should not generate expected 403s.
        if (!["participant", "student", "super_admin", "competition_admin"].includes(String(accountType ?? ""))) return;
        const { data, error } = await supabase.functions.invoke("abacus-practice-content", { body: { action: "list_videos" } });
        if (!active) return;
        if (error || data?.error) setVideoError(data?.error ?? error?.message ?? "Videos could not be loaded.");
        else setVideos(Array.isArray(data?.result) ? data.result : []);
      } catch (error) {
        if (active) setVideoError(error instanceof Error ? error.message : "Videos could not be loaded.");
      } finally {
        if (active) setVideoLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  function checkAnswer() {
    if (!answer.trim() || checked) return;
    const correct = Number(answer.trim()) === problem.answer;
    setScore(current => ({ correct: current.correct + (correct ? 1 : 0), attempted: current.attempted + 1 }));
    setChecked(true);
  }
  function nextQuestion(nextLevel = level) {
    setLevel(nextLevel); setProblem(createPracticeProblem(nextLevel)); setAnswer(""); setChecked(false); setQuestionNumber(value => value + 1);
  }

  return <section className="practice-center">
    <div className="practice-heading">
      <div><p className="eyebrow">PRACTICE STUDIO</p><h3>Unlimited Abacus Practice</h3><p>ஒவ்வொரு முறையும் புதிய கணக்குகள். Official competition exam-இலிருந்து முற்றிலும் தனி.</p></div>
      <div className="practice-stats"><span className="practice-score">{score.correct}/{score.attempted}<small>Correct</small></span><span className="practice-session-timer" role="timer">TIME {String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:{String(remainingSeconds % 60).padStart(2, "0")}<small>30 min session</small></span></div>
    </div>
    <div className="practice-controls">
      <label htmlFor="practice-level">Difficulty</label>
      <select id="practice-level" value={level} onChange={event => nextQuestion(event.target.value as PracticeLevel)}>
        <option value="starter">Starter · 2 digits</option><option value="developing">Developing · 3 digits</option><option value="challenge">Challenge · 4 digits</option>
      </select>
    </div>
    <article className="practice-question">
      <span className="card-number">QUESTION {questionNumber}</span>
      {(() => { const rows = getVerticalArithmeticRows(problem.expression); return rows ? <div className="vertical-arithmetic-question practice-studio-vertical" aria-label={problem.expression}>{rows.map((row, index) => <div className="vertical-arithmetic-row" key={index}><span className="vertical-arithmetic-operator">{row.operator}</span><span>{row.value}</span></div>)}<div className="vertical-arithmetic-answer-line" aria-hidden="true" /></div> : <p className="practice-expression">{problem.expression}</p>; })()}
      <label htmlFor="practice-answer">Your answer</label>
      <input id="practice-answer" inputMode="numeric" autoComplete="off" value={answer} onChange={event => setAnswer(event.target.value.replace(/[^0-9]/g, ""))} onKeyDown={event => { if (event.key === "Enter") checkAnswer(); }} placeholder="Enter total" disabled={checked} />
      {checked && <p className={Number(answer) === problem.answer ? "form-success" : "form-error"}>{Number(answer) === problem.answer ? "Correct! அருமை!" : "Try again next time. Correct answer: " + problem.answer}</p>}
      <div className="hero-actions"><button className="secondary" type="button" onClick={checkAnswer} disabled={!answer.trim() || checked}>Check answer</button><button className="primary" type="button" onClick={() => nextQuestion()}>Next question →</button></div>
      <p className="form-note">Unlimited fresh questions · Practice progress is kept in this session only.</p>
    </article>
    <div className="practice-video-library">
      <div><p className="eyebrow">VIDEO LEARNING</p><h3>Practice & Learning Videos</h3></div>
      <label htmlFor="practice-video-topic">Choose a learning topic</label>
      <select id="practice-video-topic" value={selectedVideoTopic} onChange={event => setSelectedVideoTopic(event.target.value)}>
        <option value="">Select topic</option>
        <option value="Abacus Basics">Abacus Basics</option>
        <option value="Finger Techniques">Finger Techniques</option>
        <option value="Speed Training">Speed Training</option>
        <option value="Mental Maths">Mental Maths</option>
        <option value="Competition Practice">Competition Practice</option>
      </select>
      {selectedVideoTopic && <p className="form-note">{selectedVideoTopic} – புதிய learning videos விரைவில் இங்கே வரும்.</p>}
      {videoLoading ? <p className="form-note">Loading videos…</p> : videoError ? <p className="form-error">{videoError}</p> : videos.length > 0 ?
        <div className="practice-video-grid">{videos.map(video => <article className="practice-video-card" key={video.id}><video controls preload="metadata" playsInline src={video.signed_url}>Your browser does not support video playback.</video><h4>{video.title}</h4>{video.description && <p>{video.description}</p>}</article>)}</div> : !selectedVideoTopic ? <p className="form-note">மேலே உள்ள options-ல் ஒரு topic தேர்வு செய்யவும்.</p> : null}
    </div>
  </section>;
}

function PracticeVideoAdmin() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [videos, setVideos] = useState<PracticeVideo[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadVideos() {
    if (!supabase) return;
    setBusy(true); setError("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("abacus-practice-content", { body: { action: "list_videos" } });
      if (invokeError || data?.error) throw new Error(data?.error ?? invokeError?.message ?? "Unable to load videos.");
      setVideos(Array.isArray(data?.result) ? data.result : []);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load videos."); }
    finally { setBusy(false); }
  }
  useEffect(() => { void loadVideos(); }, []);

  async function uploadVideo(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !file) return;
    if (!["video/mp4", "video/webm", "video/quicktime"].includes(file.type)) { setError("MP4, WebM or MOV video only."); return; }
    if (file.size < 1 || file.size > 524288000) { setError("Video must be smaller than 500 MB."); return; }
    setBusy(true); setError(""); setMessage("");
    let uploadedPath = "";
    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) throw new Error("Admin session expired. Sign in again.");
      const ext = file.type === "video/mp4" ? "mp4" : file.type === "video/webm" ? "webm" : "mov";
      uploadedPath = "learning-videos/" + userData.user.id + "/" + crypto.randomUUID() + "." + ext;
      const { error: uploadError } = await supabase.storage.from("abacus-learning-videos").upload(uploadedPath, file, { contentType: file.type, upsert: false });
      if (uploadError) throw new Error(uploadError.message);
      const { data, error: registerError } = await supabase.functions.invoke("abacus-practice-content", { body: { action: "register_video", title: title.trim(), description: description.trim(), object_path: uploadedPath, mime_type: file.type, file_size_bytes: file.size } });
      if (registerError || data?.error) { await supabase.storage.from("abacus-learning-videos").remove([uploadedPath]); throw new Error(data?.error ?? registerError?.message ?? "Video details could not be saved."); }
      setMessage("Video uploaded successfully. Publish it when ready for students."); setTitle(""); setDescription(""); setFile(null);
      const input = document.getElementById("practice-video-file") as HTMLInputElement | null; if (input) input.value = "";
      await loadVideos();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Video upload failed."); }
    finally { setBusy(false); }
  }

  async function setPublished(video: PracticeVideo) {
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    const { data, error: invokeError } = await supabase.functions.invoke("abacus-practice-content", { body: { action: "set_video_published", video_id: video.id, is_published: !video.is_published } });
    if (invokeError || data?.error) setError(data?.error ?? invokeError?.message ?? "Publish update failed.");
    else { setMessage(video.title + (data.result.is_published ? " published." : " unpublished.")); await loadVideos(); }
    setBusy(false);
  }
  async function deleteVideo(video: PracticeVideo) {
    if (!supabase || !window.confirm("Delete this video permanently?")) return;
    setBusy(true); setError(""); setMessage("");
    const { data, error: invokeError } = await supabase.functions.invoke("abacus-practice-content", { body: { action: "delete_video", video_id: video.id } });
    if (invokeError || data?.error) setError(data?.error ?? invokeError?.message ?? "Video delete failed.");
    else { setVideos(current => current.filter(item => item.id !== video.id)); setMessage("Video deleted."); }
    setBusy(false);
  }

  return <section className="auth-form practice-admin">
    <p className="eyebrow">CONTENT MANAGEMENT</p><h3>Practice Videos · Admin Upload</h3>
    <p className="form-note">Super Admin மற்றும் Competition Admin இருவரும் upload, publish, unpublish, delete செய்யலாம். Student portal-ல் published videos மட்டும் தெரியும்.</p>
    <form className="auth-form" onSubmit={uploadVideo}>
      <label htmlFor="practice-video-title">Video title</label><input id="practice-video-title" required minLength={2} maxLength={160} value={title} onChange={event => setTitle(event.target.value)} placeholder="e.g. Soroban addition basics" />
      <label htmlFor="practice-video-description">Description</label><textarea id="practice-video-description" rows={3} maxLength={2000} value={description} onChange={event => setDescription(event.target.value)} placeholder="What will students learn in this video?" />
      <label htmlFor="practice-video-file">Choose video · MP4 / WebM / MOV · Max 500 MB</label><input id="practice-video-file" type="file" accept="video/mp4,video/webm,video/quicktime" required onChange={event => setFile(event.target.files?.[0] ?? null)} />
      <button className="primary" type="submit" disabled={busy || !file || title.trim().length < 2}>{busy ? "Uploading…" : "Upload video"}</button>
    </form>
    <div className="practice-admin-list"><div className="hero-actions"><h4>Uploaded videos</h4><button className="secondary" type="button" disabled={busy} onClick={() => void loadVideos()}>Refresh</button></div>
      {videos.map(video => <article className="info-card" key={video.id}><h4>{video.title}</h4><p>{video.description || "No description"} · {(video.file_size_bytes / 1048576).toFixed(1)} MB</p><span className="status-tag">{video.is_published ? "Published" : "Draft"}</span><div className="hero-actions"><button className="secondary" type="button" disabled={busy} onClick={() => void setPublished(video)}>{video.is_published ? "Unpublish" : "Publish for students"}</button><button className="secondary" type="button" disabled={busy} onClick={() => void deleteVideo(video)}>Delete</button></div></article>)}
    </div>
    {message && <p role="status" className="form-success">{message}</p>}{error && <p role="alert" className="form-error">{error}</p>}
  </section>;
}


type ExamQuestion = { question_id: string; sequence_no: number; question: unknown };
type CompetitionEntry = { competition_id: string; title: string; description: string | null; status: string; starts_at: string | null; ends_at: string | null; registration_status: string; eligibility_status: string; age_group: string | null; can_start: boolean };
type ExamSession = { attempt_id: string; status: string; started_at: string; server_now: string; deadline_at: string; questions: ExamQuestion[] };
type QueuedAnswer = { response: string; response_version: number; client_saved_at: string };

type PublicQuestionPayload = { question?: unknown; options?: unknown; language?: unknown; topic?: unknown; subtopic?: unknown };
function ExamQuestionCard({ item, answer, waiting, disabled, onAnswer }: {
  item: ExamQuestion; answer: string; waiting: boolean; disabled: boolean; onAnswer: (value: string) => void;
}) {
  const { t } = useLanguage();
  const payload = item.question && typeof item.question === "object" && !Array.isArray(item.question)
    ? item.question as PublicQuestionPayload : null;
  const prompt = typeof payload?.question === "string" ? payload.question
    : typeof item.question === "string" ? item.question : "Question content is unavailable.";
  const options = Array.isArray(payload?.options)
    ? payload.options.filter((value): value is string => typeof value === "string") : [];
  return <article className="exam-question" aria-labelledby={"question-title-" + item.question_id}>
    <div className="question-heading">
      <span id={"question-title-" + item.question_id}>QUESTION {item.sequence_no}</span>
      <span>{waiting ? "Waiting to sync" : "Response unchanged"}</span>
    </div>
    {typeof payload?.topic === "string" && <p className="question-topic">{payload.topic}{typeof payload.subtopic === "string" ? " · " + payload.subtopic : ""}</p>}
    <p className="question-prompt">{prompt}</p>
    {options.length > 0 ? <fieldset className="exam-options" disabled={disabled}>
      <legend>{t("adminSelectAnswer")}</legend>
      {options.map((option, index) => <button key={index} type="button"
        className={"exam-option" + (answer === option ? " selected" : "")}
        aria-pressed={answer === option} onClick={() => onAnswer(option)}>
        <span className="option-letter">{String.fromCharCode(65 + index)}</span>{option}
      </button>)}
    </fieldset> : <>
      <label htmlFor={"answer-" + item.question_id}>{t("adminYourAnswer")}</label>
      <input id={"answer-" + item.question_id} value={answer}
        onChange={event => onAnswer(event.target.value)} disabled={disabled} autoComplete="off" />
    </>}
  </article>;
}


type PracticeQuestion = { question_id: string; sequence_no: number; question: { question?: string; options?: string[] } };
type DailyPracticeSession = { attempt_id: string; practice_date: string; status: string; score?: number | null; total_marks?: number; saved_answers?: Record<string, string>; question_seconds?: number; remaining_seconds?: number; questions: PracticeQuestion[] };
const dailyProgressLabels:Record<Language,{answered:string;remaining:string;of:string;confirmPartial:string;firstUnanswered:string;allAnswered:string;review:string;reviewed:string;nextReview:string;reviewCount:string;showMarked:string;showAll:string;showUnanswered:string;clearMarks:string;confirmSubmit:string}> = {
 en:{answered:"Answered",remaining:"Still to answer",of:"of 160 questions",confirmPartial:"Some questions are unanswered. Submit anyway?",firstUnanswered:"Go to first unanswered",allAnswered:"All answered",review:"Mark for review",reviewed:"Marked for review",nextReview:"Next marked",reviewCount:"Marked for review",showMarked:"Show marked only",showAll:"Show all questions",showUnanswered:"Show unanswered only",clearMarks:"Clear review marks",confirmSubmit:"Review this summary and submit?"},
 ta:{answered:"பதிலளித்தவை",remaining:"இன்னும் பதிலளிக்க வேண்டியவை",of:"160 கேள்விகளில்",confirmPartial:"சில கேள்விகளுக்கு பதிலளிக்கவில்லை. இப்போதே சமர்ப்பிக்கவா?",firstUnanswered:"முதல் பதிலளிக்காத கேள்விக்குச் செல்",allAnswered:"அனைத்திற்கும் பதிலளிக்கப்பட்டது",review:"மீண்டும் பார்க்க குறிக்கவும்",reviewed:"மீளாய்வுக்குக் குறிக்கப்பட்டது",nextReview:"அடுத்த குறிக்கப்பட்டது",reviewCount:"மீளாய்வுக்குக் குறிக்கப்பட்டவை",showMarked:"குறித்தவற்றை மட்டும் காட்டு",showAll:"அனைத்துக் கேள்விகளையும் காட்டு",showUnanswered:"பதிலளிக்காதவற்றை மட்டும் காட்டு",clearMarks:"மீளாய்வு குறிகளை நீக்கு",confirmSubmit:"இந்த விவரங்களைச் சரிபார்த்து சமர்ப்பிக்கவா?"},
 hi:{answered:"उत्तर दिए",remaining:"उत्तर देना बाकी",of:"160 प्रश्नों में से",confirmPartial:"कुछ प्रश्नों के उत्तर नहीं दिए गए हैं। फिर भी जमा करें?",firstUnanswered:"पहले अनुत्तरित प्रश्न पर जाएँ",allAnswered:"सभी के उत्तर दिए गए",review:"समीक्षा के लिए चिह्नित करें",reviewed:"समीक्षा के लिए चिह्नित",nextReview:"अगला चिह्नित",reviewCount:"समीक्षा के लिए चिह्नित",showMarked:"केवल चिह्नित दिखाएँ",showAll:"सभी प्रश्न दिखाएँ",showUnanswered:"केवल अनुत्तरित दिखाएँ",clearMarks:"समीक्षा चिह्न हटाएँ",confirmSubmit:"इस सारांश की जाँच करके जमा करें?"},
 te:{answered:"సమాధానమిచ్చినవి",remaining:"ఇంకా సమాధానం ఇవ్వాల్సినవి",of:"160 ప్రశ్నల్లో",confirmPartial:"కొన్ని ప్రశ్నలకు సమాధానం ఇవ్వలేదు. అయినా సమర్పించాలా?",firstUnanswered:"మొదటి సమాధానం లేని ప్రశ్నకు వెళ్లండి",allAnswered:"అన్నింటికీ సమాధానమిచ్చారు",review:"సమీక్ష కోసం గుర్తించండి",reviewed:"సమీక్షకు గుర్తించారు",nextReview:"తదుపరి గుర్తించినది",reviewCount:"సమీక్షకు గుర్తించినవి",showMarked:"గుర్తించినవి మాత్రమే చూపించు",showAll:"అన్ని ప్రశ్నలు చూపించు",showUnanswered:"సమాధానం లేనివి మాత్రమే చూపించు",clearMarks:"సమీక్ష గుర్తులను తొలగించు",confirmSubmit:"ఈ వివరాలను పరిశీలించి సమర్పించాలా?"},
 kn:{answered:"ಉತ್ತರಿಸಿದವು",remaining:"ಉತ್ತರಿಸಬೇಕಾದವು",of:"160 ಪ್ರಶ್ನೆಗಳಲ್ಲಿ",confirmPartial:"ಕೆಲವು ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿಲ್ಲ. ಆದರೂ ಸಲ್ಲಿಸಬೇಕೇ?",firstUnanswered:"ಮೊದಲ ಉತ್ತರಿಸದ ಪ್ರಶ್ನೆಗೆ ಹೋಗಿ",allAnswered:"ಎಲ್ಲಕ್ಕೂ ಉತ್ತರಿಸಲಾಗಿದೆ",review:"ಪರಿಶೀಲನೆಗೆ ಗುರುತಿಸಿ",reviewed:"ಪರಿಶೀಲನೆಗೆ ಗುರುತಿಸಲಾಗಿದೆ",nextReview:"ಮುಂದಿನ ಗುರುತಿಸಿದುದು",reviewCount:"ಪರಿಶೀಲನೆಗೆ ಗುರುತಿಸಿದವು",showMarked:"ಗುರುತಿಸಿದವು ಮಾತ್ರ ತೋರಿಸಿ",showAll:"ಎಲ್ಲಾ ಪ್ರಶ್ನೆಗಳನ್ನು ತೋರಿಸಿ",showUnanswered:"ಉತ್ತರಿಸದವು ಮಾತ್ರ ತೋರಿಸಿ",clearMarks:"ಪರಿಶೀಲನೆ ಗುರುತುಗಳನ್ನು ತೆರವುಗೊಳಿಸಿ",confirmSubmit:"ಈ ಸಾರಾಂಶವನ್ನು ಪರಿಶೀಲಿಸಿ ಸಲ್ಲಿಸಬೇಕೇ?"},
 ml:{answered:"ഉത്തരം നൽകിയവ",remaining:"ഉത്തരം നൽകാനുള്ളവ",of:"160 ചോദ്യങ്ങളിൽ",confirmPartial:"ചില ചോദ്യങ്ങൾക്ക് ഉത്തരം നൽകിയിട്ടില്ല. എന്നിട്ടും സമർപ്പിക്കണോ?",firstUnanswered:"ആദ്യത്തെ ഉത്തരം നൽകാത്ത ചോദ്യത്തിലേക്ക് പോകുക",allAnswered:"എല്ലാത്തിനും ഉത്തരം നൽകി",review:"പരിശോധനയ്ക്കായി അടയാളപ്പെടുത്തുക",reviewed:"പരിശോധനയ്ക്കായി അടയാളപ്പെടുത്തി",nextReview:"അടുത്തതായി അടയാളപ്പെടുത്തിയത്",reviewCount:"പരിശോധനയ്ക്കായി അടയാളപ്പെടുത്തിയത്",showMarked:"അടയാളപ്പെടുത്തിയവ മാത്രം",showAll:"എല്ലാ ചോദ്യങ്ങളും കാണിക്കുക",showUnanswered:"ഉത്തരം നൽകാത്തവ മാത്രം കാണിക്കുക",clearMarks:"പരിശോധന അടയാളങ്ങൾ നീക്കുക",confirmSubmit:"ഈ സംഗ്രഹം പരിശോധിച്ച് സമർപ്പിക്കണോ?"}
};
const dailyResultLabels: Record<Language,{excellent:string;good:string;practice:string;keepGoing:string;accuracy:string;answered:string;unanswered:string;reviewed:string;reviewNote:string;answerReview:string;notAnswered:string;downloadPdf:string;reportTitle:string;practiceDate:string;scoreLabel:string;shareResult:string;shareDone:string;shareFailed:string}> = {
  en:{excellent:"Excellent work! Outstanding accuracy.",good:"Good effort! Keep practising to improve further.",practice:"Good start. Review your methods and practise again.",keepGoing:"Keep going. Every practice helps you improve.",accuracy:"Accuracy",answered:"Answered",unanswered:"Unanswered",reviewed:"Marked for review",reviewNote:"Your selected answers are shown below. Correct answers are not displayed here.",answerReview:"Your answer review",notAnswered:"Not answered",downloadPdf:"Save result as PDF",reportTitle:"Daily Practice Result",practiceDate:"Practice date",scoreLabel:"Final score",shareResult:"Share result",shareDone:"Result shared or copied.",shareFailed:"Unable to share this result on this device."},
  ta:{excellent:"அருமை! மிகச் சிறந்த துல்லியம்.",good:"நல்ல முயற்சி! மேலும் முன்னேற தொடர்ந்து பயிற்சி செய்யுங்கள்.",practice:"நல்ல தொடக்கம். கணக்கிடும் முறைகளை மீண்டும் பயிற்சி செய்யுங்கள்.",keepGoing:"தொடர்ந்து முயற்சி செய்யுங்கள். ஒவ்வொரு பயிற்சியும் முன்னேற்றம் தரும்.",accuracy:"துல்லியம்",answered:"பதிலளித்தவை",unanswered:"பதிலளிக்காதவை",reviewed:"மறுபரிசீலனை குறிகள்",reviewNote:"நீங்கள் தேர்ந்தெடுத்த பதில்கள் கீழே காட்டப்படும். சரியான பதில்கள் இங்கே காட்டப்படாது.",answerReview:"உங்கள் பதில்களின் பார்வை",notAnswered:"பதிலளிக்கவில்லை",downloadPdf:"முடிவை PDF-ஆக சேமிக்கவும்",reportTitle:"தினசரி பயிற்சி முடிவு",practiceDate:"பயிற்சி தேதி",scoreLabel:"இறுதி மதிப்பெண்",shareResult:"முடிவைப் பகிரவும்",shareDone:"முடிவு பகிரப்பட்டது அல்லது நகலெடுக்கப்பட்டது.",shareFailed:"இந்த சாதனத்தில் முடிவைப் பகிர முடியவில்லை."},
  hi:{excellent:"शानदार! बहुत अच्छी सटीकता।",good:"अच्छा प्रयास! और बेहतर होने के लिए अभ्यास जारी रखें।",practice:"अच्छी शुरुआत। तरीकों की समीक्षा करें और फिर अभ्यास करें।",keepGoing:"प्रयास जारी रखें। हर अभ्यास आपको बेहतर बनाता है।",accuracy:"सटीकता",answered:"उत्तर दिए",unanswered:"अनुत्तरित",reviewed:"समीक्षा के लिए चिह्नित",reviewNote:"आपके चुने हुए उत्तर नीचे दिखाए गए हैं। सही उत्तर यहाँ नहीं दिखाए जाते।",answerReview:"आपके उत्तरों की समीक्षा",notAnswered:"उत्तर नहीं दिया",downloadPdf:"परिणाम PDF में सेव करें",reportTitle:"दैनिक अभ्यास परिणाम",practiceDate:"अभ्यास की तारीख",scoreLabel:"अंतिम स्कोर",shareResult:"परिणाम साझा करें",shareDone:"परिणाम साझा या कॉपी किया गया।",shareFailed:"इस डिवाइस पर परिणाम साझा नहीं किया जा सका।"},
  te:{excellent:"అద్భుతం! చాలా మంచి ఖచ్చితత్వం.",good:"మంచి ప్రయత్నం! మరింత మెరుగుపడటానికి అభ్యాసం కొనసాగించండి.",practice:"మంచి ప్రారంభం. పద్ధతులను సమీక్షించి మళ్లీ అభ్యాసం చేయండి.",keepGoing:"కొనసాగించండి. ప్రతి అభ్యాసం మిమ్మల్ని మెరుగుపరుస్తుంది.",accuracy:"ఖచ్చితత్వం",answered:"సమాధానాలు ఇచ్చినవి",unanswered:"సమాధానాలు లేనివి",reviewed:"సమీక్షకు గుర్తించినవి",reviewNote:"మీరు ఎంచుకున్న సమాధానాలు క్రింద చూపబడతాయి. సరైన సమాధానాలు ఇక్కడ చూపబడవు.",answerReview:"మీ సమాధానాల సమీక్ష",notAnswered:"సమాధానం ఇవ్వలేదు",downloadPdf:"ఫలితాన్ని PDFగా సేవ్ చేయండి",reportTitle:"రోజువారీ అభ్యాస ఫలితం",practiceDate:"అభ్యాస తేదీ",scoreLabel:"తుది స్కోరు",shareResult:"ఫలితాన్ని పంచుకోండి",shareDone:"ఫలితం పంచబడింది లేదా కాపీ చేయబడింది.",shareFailed:"ఈ పరికరంలో ఫలితాన్ని పంచలేకపోయాం."},
  kn:{excellent:"ಅದ್ಭುತ! ಅತ್ಯುತ್ತಮ ನಿಖರತೆ.",good:"ಉತ್ತಮ ಪ್ರಯತ್ನ! ಇನ್ನಷ್ಟು ಸುಧಾರಿಸಲು ಅಭ್ಯಾಸ ಮುಂದುವರಿಸಿ.",practice:"ಉತ್ತಮ ಆರಂಭ. ವಿಧಾನಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಅಭ್ಯಾಸ ಮಾಡಿ.",keepGoing:"ಮುಂದುವರಿಸಿ. ಪ್ರತಿ ಅಭ್ಯಾಸವೂ ನಿಮ್ಮನ್ನು ಉತ್ತಮಗೊಳಿಸುತ್ತದೆ.",accuracy:"ನಿಖರತೆ",answered:"ಉತ್ತರಿಸಿದವು",unanswered:"ಉತ್ತರಿಸದವು",reviewed:"ಮರುಪರಿಶೀಲನೆಗೆ ಗುರುತಿಸಿದವು",reviewNote:"ನೀವು ಆಯ್ಕೆ ಮಾಡಿದ ಉತ್ತರಗಳನ್ನು ಕೆಳಗೆ ತೋರಿಸಲಾಗಿದೆ. ಸರಿಯಾದ ಉತ್ತರಗಳನ್ನು ಇಲ್ಲಿ ತೋರಿಸಲಾಗುವುದಿಲ್ಲ.",answerReview:"ನಿಮ್ಮ ಉತ್ತರಗಳ ಪರಿಶೀಲನೆ",notAnswered:"ಉತ್ತರಿಸಿಲ್ಲ",downloadPdf:"ಫಲಿತಾಂಶವನ್ನು PDF ಆಗಿ ಉಳಿಸಿ",reportTitle:"ದೈನಂದಿನ ಅಭ್ಯಾಸ ಫಲಿತಾಂಶ",practiceDate:"ಅಭ್ಯಾಸದ ದಿನಾಂಕ",scoreLabel:"ಅಂತಿಮ ಅಂಕ",shareResult:"ಫಲಿತಾಂಶ ಹಂಚಿಕೊಳ್ಳಿ",shareDone:"ಫಲಿತಾಂಶ ಹಂಚಲಾಗಿದೆ ಅಥವಾ ನಕಲಿಸಲಾಗಿದೆ.",shareFailed:"ಈ ಸಾಧನದಲ್ಲಿ ಫಲಿತಾಂಶ ಹಂಚಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."},
  ml:{excellent:"മികച്ചത്! വളരെ നല്ല കൃത്യത.",good:"നല്ല ശ്രമം! കൂടുതൽ മെച്ചപ്പെടാൻ പരിശീലനം തുടരുക.",practice:"നല്ല തുടക്കം. രീതികൾ പരിശോധിച്ച് വീണ്ടും പരിശീലിക്കുക.",keepGoing:"തുടരുക. ഓരോ പരിശീലനവും നിങ്ങളെ മെച്ചപ്പെടുത്തും.",accuracy:"കൃത്യത",answered:"ഉത്തരം നൽകിയവ",unanswered:"ഉത്തരം നൽകാത്തവ",reviewed:"പരിശോധനയ്ക്ക് അടയാളപ്പെടുത്തിയവ",reviewNote:"നിങ്ങൾ തിരഞ്ഞെടുത്ത ഉത്തരങ്ങൾ താഴെ കാണാം. ശരിയുത്തരങ്ങൾ ഇവിടെ കാണിക്കില്ല.",answerReview:"നിങ്ങളുടെ ഉത്തരങ്ങളുടെ അവലോകനം",notAnswered:"ഉത്തരം നൽകിയില്ല",downloadPdf:"ഫലം PDF ആയി സംരക്ഷിക്കുക",reportTitle:"ദൈനംദിന പരിശീലന ഫലം",practiceDate:"പരിശീലന തീയതി",scoreLabel:"അന്തിമ സ്കോർ",shareResult:"ഫലം പങ്കിടുക",shareDone:"ഫലം പങ്കിട്ടു അല്ലെങ്കിൽ പകർത്തി.",shareFailed:"ഈ ഉപകരണത്തിൽ ഫലം പങ്കിടാനായില്ല."}
};

function getVerticalArithmeticRows(value: string): Array<{ operator: string; value: string }> | null {
  const normalized = value.replace(/,/g, "");
  if (!/^\s*\d+(?:\.\d+)?(?:\s*[+\-−×x÷]\s*\d+(?:\.\d+)?)+\s*(?:=\s*\??)?\s*$/i.test(normalized)) return null;
  const rows: Array<{ operator: string; value: string }> = [];
  const tokens = normalized.matchAll(/([+\-−×x÷])?\s*(\d+(?:\.\d+)?)/g);
  for (const token of tokens) rows.push({ operator: token[1] ?? "", value: token[2] });
  return rows.length >= 2 ? rows : null;
}

function StudentDailyPractice({ competitionId }: { competitionId: string }) {
  const [practice, setPractice] = useState<DailyPracticeSession | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [reviewFlags, setReviewFlags] = useState<Record<string, boolean>>({});
  const [showReviewOnly, setShowReviewOnly] = useState(false);
  const [showUnansweredOnly, setShowUnansweredOnly] = useState(false);
  const [result, setResult] = useState<{ score: number; total_marks: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [timeoutTriggered, setTimeoutTriggered] = useState(false);
  const [error, setError] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  async function call(action: string, extra: Record<string, unknown> = {}) {
    if (!supabase) throw new Error("Participant sign-in is required.");
    let lastError: Error | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const { data, error: invokeError } = await supabase.functions.invoke("abacus-exam-engine", { body: { action, ...extra } });
        if (invokeError) {
          let detail = invokeError.message || "Practice service request failed.";
          const response = (invokeError as { context?: unknown }).context;
          if (response instanceof Response) {
            try {
              const payload = await response.clone().json() as { error?: string; message?: string; details?: string };
              detail = payload.error || payload.message || payload.details || detail;
            } catch { /* Keep the SDK message when the response is not JSON. */ }
            if (response.status) detail += " (HTTP " + response.status + ")";
          }
          throw new Error(detail);
        }
        if (data?.error) throw new Error(data.error);
        return data?.result;
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : "Network request failed";
        lastError = new Error(message);
        const transient = /network|fetch|timeout|connection|429|500|502|503|504|temporar|unavailable/i.test(message);
        if (!transient || attempt === 2) break;
        await new Promise(resolve => window.setTimeout(resolve, 700 * (2 ** attempt)));
      }
    }
    throw lastError ?? new Error("Unable to reach the practice server.");
  }
  async function start() {
    if (!navigator.onLine) { setError("You are offline. Reconnect before starting today's practice."); return; }
    setBusy(true); setError(""); setResult(null);
    try {
      const value = await call("start_daily_practice", { competition_id: competitionId });
      if (!value?.attempt_id || !Array.isArray(value.questions) || value.questions.length !== 160) throw new Error("Today's practice set is not ready. Please contact the competition team.");
      const session = value as DailyPracticeSession;
      setPractice(session);
      setAnswers(session.saved_answers ?? {});
      setReviewFlags({});
      setShowReviewOnly(false);
      setShowUnansweredOnly(false);
      setRemainingSeconds(Math.max(0, Number(session.remaining_seconds ?? 1800)));
      setTimeoutTriggered(false);
      if (session.status === "submitted") setResult({ score: Number(session.score ?? 0), total_marks: Number(session.total_marks ?? 160) });
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to start today's practice."); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    if (!practice || result || remainingSeconds === null || remainingSeconds <= 0) return;
    const timer = window.setInterval(() => setRemainingSeconds(current => current === null ? null : Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [practice?.attempt_id, result, remainingSeconds]);
  useEffect(() => {
    if (!practice || result || remainingSeconds !== 0 || timeoutTriggered || busy) return;
    setTimeoutTriggered(true);
    void submit();
  }, [practice?.attempt_id, result, remainingSeconds, timeoutTriggered, busy]);
  async function selectAnswer(questionId: string, option: string) {
    if (!practice || result || busy) return;
    setAnswers(current => ({ ...current, [questionId]: option }));
    if (!navigator.onLine) {
      setSaveStatus("Offline · answer kept on this screen. Reconnect to save it.");
      return;
    }
    setBusy(true);
    setSaveStatus("Saving answer…");
    try {
      await call("save_practice_response", { attempt_id: practice.attempt_id, question_id: questionId, response: option });
      setSaveStatus("Answer saved securely");
    } catch (e) {
      setSaveStatus("Not synced yet · keep this page open and retry when connected");
      setError(e instanceof Error ? e.message : "Unable to save answer.");
    } finally { setBusy(false); }
  }
  async function submit() {
    if (!practice || busy || result) return;
    if (remainingSeconds !== 0) {
      const markedCount = Object.values(reviewFlags).filter(Boolean).length;
      const summary = [
        dailyProgressLabels[language].answered + ": " + answeredCount + "/" + practice.questions.length,
        dailyProgressLabels[language].remaining + ": " + (practice.questions.length - answeredCount),
        dailyProgressLabels[language].reviewCount + ": " + markedCount,
        practice.questions.some(q => !answers[q.question_id]) ? dailyProgressLabels[language].confirmPartial : dailyProgressLabels[language].confirmSubmit
      ].join("\n");
      if (!window.confirm(summary)) return;
    }
    if (!navigator.onLine) { setError("Connection unavailable. Your answers are still on this screen. Reconnect and submit again."); return; }
    setBusy(true); setError("");
    try {
      for (const q of practice.questions) {
        if (answers[q.question_id]) await call("save_practice_response", { attempt_id: practice.attempt_id, question_id: q.question_id, response: answers[q.question_id] });
      }
      const value = await call("submit_daily_practice", { attempt_id: practice.attempt_id });
      setResult({ score: Number(value.score ?? 0), total_marks: Number(value.total_marks ?? 160) });
      setShowReviewOnly(false);
      setShowUnansweredOnly(false);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unable to submit practice.";
      setError(/network|fetch|timeout|connection|429|500|502|503|504|temporar|unavailable/i.test(message)
        ? "Connection interrupted. Your answers are still on this screen. Check your network and submit again."
        : message);
    }
    finally { setBusy(false); }
  }
  useEffect(() => {
    if (!practice || !timeoutTriggered || remainingSeconds !== 0 || result || busy) return;
    const retryTimedOutSubmission = () => {
      if (navigator.onLine) void submit();
    };
    window.addEventListener("online", retryTimedOutSubmission);
    return () => window.removeEventListener("online", retryTimedOutSubmission);
  }, [practice?.attempt_id, timeoutTriggered, remainingSeconds, result, busy, answers]);
  const { language } = useLanguage();
  const answeredCount = practice ? practice.questions.filter(q => Boolean(answers[q.question_id])).length : 0;
  const progressPercent = Math.round(answeredCount / (practice?.questions.length || 160) * 100);
  async function shareDailyResult() {
    if (!practice || !result) return;
    const accuracy = Math.round(result.score / Math.max(1, result.total_marks) * 100);
    const message = "VATTAMS International Abacus Competition\\n"+dailyResultLabels[language].reportTitle+"\\n"+dailyResultLabels[language].practiceDate+": "+practice.practice_date+"\\n"+dailyResultLabels[language].scoreLabel+": "+result.score+"/"+result.total_marks+"\\n"+dailyResultLabels[language].accuracy+": "+accuracy+"%";
    try {
      if (navigator.share) await navigator.share({ title: dailyResultLabels[language].reportTitle, text: message });
      else if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(message);
      else throw new Error("Share unavailable");
      setShareStatus(dailyResultLabels[language].shareDone);
    } catch (cause) {
      if (cause instanceof Error && cause.name === "AbortError") return;
      try {
        if (!navigator.clipboard?.writeText) throw cause;
        await navigator.clipboard.writeText(message);
        setShareStatus(dailyResultLabels[language].shareDone);
      } catch { setShareStatus(dailyResultLabels[language].shareFailed); }
    }
  }
  function downloadDailyResultPdf() {
    if (!practice || !result) return;
    const esc = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char] as string));
    const rows = practice.questions.map(q => "<tr><td>Q"+esc(q.sequence_no)+"</td><td>"+esc(q.question?.question ?? "Question unavailable")+"</td><td>"+esc(answers[q.question_id] ?? dailyResultLabels[language].notAnswered)+"</td><td>"+(reviewFlags[q.question_id] ? "★" : "—")+"</td></tr>").join("");
    const accuracy = Math.round(result.score / Math.max(1,result.total_marks) * 100);
    const html = "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>"+esc(dailyResultLabels[language].reportTitle)+"</title><style>body{font-family:Arial,sans-serif;color:#172033;padding:24px;max-width:850px;margin:auto}h1{font-size:22px}.metrics{display:flex;gap:12px;flex-wrap:wrap;margin:18px 0}.metric{border:1px solid #ccd3df;border-radius:8px;padding:12px;min-width:130px}table{width:100%;border-collapse:collapse;margin-top:18px}th,td{border:1px solid #d7dce5;padding:8px;text-align:left;font-size:12px}th{background:#f2f4f8}@media print{body{padding:0}}</style></head><body><h1>VATTAMS International Abacus Competition</h1><h2>"+esc(dailyResultLabels[language].reportTitle)+"</h2><p>"+esc(dailyResultLabels[language].practiceDate)+": "+esc(practice.practice_date)+"</p><div class='metrics'><div class='metric'><strong>"+esc(dailyResultLabels[language].scoreLabel)+"</strong><p>"+esc(result.score)+" / "+esc(result.total_marks)+"</p></div><div class='metric'><strong>"+esc(dailyResultLabels[language].accuracy)+"</strong><p>"+accuracy+"%</p></div><div class='metric'><strong>"+esc(dailyResultLabels[language].answered)+"</strong><p>"+answeredCount+"/10</p></div></div><table><thead><tr><th>Q</th><th>Question</th><th>"+esc(dailyResultLabels[language].answerReview)+"</th><th>★</th></tr></thead><tbody>"+rows+"</tbody></table><p>"+esc(dailyResultLabels[language].reviewNote)+"</p><script>window.onload=()=>window.print()<\/script></body></html>";
    const popup = window.open("", "_blank");
    if (!popup) { setError("Allow pop-ups to save the PDF report."); return; }
    popup.document.open(); popup.document.write(html); popup.document.close();
  }
  return <section className="info-card daily-practice-card">
    <span className="card-number">DAILY PRACTICE · 160 QUESTIONS</span>
    <h3>Today's Abacus Practice</h3>
    {!practice ? <button className="secondary" type="button" disabled={busy} onClick={() => void start()}>{busy ? "Loading…" : "Start today's practice"}</button> : <>
      <p>{practice.practice_date} · Questions are selected for your age group.</p>
      <section className="daily-answer-progress" aria-label={dailyProgressLabels[language].answered+" "+answeredCount+" "+dailyProgressLabels[language].of}>
        <div><strong>{dailyProgressLabels[language].answered}: {answeredCount}/{practice.questions.length}</strong><span>{dailyProgressLabels[language].remaining}: {practice.questions.length-answeredCount}</span></div>
        <div className="learning-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={practice.questions.length} aria-valuenow={answeredCount}><i style={{width:progressPercent+"%"}}/></div>
      </section>
      {!result && remainingSeconds !== null && <p className="practice-timer" role="timer" aria-live="off">Time remaining: {String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:{String(remainingSeconds % 60).padStart(2, "0")}</p>}
      {!result && <nav className="daily-question-nav" aria-label="Question navigator">
        <strong>Jump to question · {Object.values(reviewFlags).filter(Boolean).length} {dailyProgressLabels[language].reviewCount}</strong>
        <button type="button" className="secondary" disabled={!practice.questions.some(q=>reviewFlags[q.question_id])} onClick={() => { const flagged=practice.questions.find(q=>reviewFlags[q.question_id]); if(flagged) document.getElementById("daily-question-"+flagged.question_id)?.scrollIntoView({behavior:"smooth",block:"center"}); }}>{dailyProgressLabels[language].nextReview}</button>
        <button type="button" className="secondary" disabled={!Object.values(reviewFlags).some(Boolean)} aria-pressed={showReviewOnly} onClick={() => { setShowReviewOnly(value => !value); setShowUnansweredOnly(false); }}>{showReviewOnly ? dailyProgressLabels[language].showAll : dailyProgressLabels[language].showMarked}</button>
        <button type="button" className="secondary" disabled={answeredCount===practice.questions.length} aria-pressed={showUnansweredOnly} onClick={() => { setShowUnansweredOnly(value => !value); setShowReviewOnly(false); }}>{dailyProgressLabels[language].showUnanswered}</button>
        {Object.values(reviewFlags).some(Boolean) && <button type="button" className="secondary" onClick={() => { setReviewFlags({}); setShowReviewOnly(false); }}>{dailyProgressLabels[language].clearMarks}</button>}
        <button type="button" className="secondary" disabled={answeredCount===practice.questions.length} onClick={() => { const first=practice.questions.find(q=>!answers[q.question_id]); if(first) document.getElementById("daily-question-"+first.question_id)?.scrollIntoView({behavior:"smooth",block:"center"}); }}>{answeredCount===practice.questions.length?dailyProgressLabels[language].allAnswered:dailyProgressLabels[language].firstUnanswered}</button>
        <div>{practice.questions.map(q => <button key={q.question_id} type="button"
          className={"daily-question-nav-item" + (answers[q.question_id] ? " answered" : "") + (reviewFlags[q.question_id] ? " flagged" : "")}
          aria-label={"Go to question "+q.sequence_no+(answers[q.question_id] ? ", answered" : ", unanswered")}
          onClick={() => document.getElementById("daily-question-"+q.question_id)?.scrollIntoView({behavior:"smooth",block:"center"})}>
          {q.sequence_no}{reviewFlags[q.question_id] ? " ★" : answers[q.question_id] ? " ✓" : ""}
        </button>)}</div>
      </nav>}
      {practice.questions.filter(q => (!showReviewOnly || reviewFlags[q.question_id]) && (!showUnansweredOnly || !answers[q.question_id])).map(q => <article id={"daily-question-"+q.question_id} className="exam-question" key={q.question_id}>
        <div className="question-heading"><span>QUESTION {q.sequence_no}</span>{!result && <button type="button" className="secondary daily-review-toggle" aria-pressed={Boolean(reviewFlags[q.question_id])} onClick={() => setReviewFlags(current => ({...current,[q.question_id]:!current[q.question_id]}))}>{reviewFlags[q.question_id] ? dailyProgressLabels[language].reviewed : dailyProgressLabels[language].review}</button>}</div>
        {(() => {
          const prompt = q.question?.question ?? "Question unavailable";
          const verticalRows = getVerticalArithmeticRows(prompt);
          return verticalRows ? <div className="vertical-arithmetic-question" aria-label={prompt}>
            {verticalRows.map((row, index) => <div className="vertical-arithmetic-row" key={index}>
              <span className="vertical-arithmetic-operator">{row.operator}</span><span>{row.value}</span>
            </div>)}
            <div className="vertical-arithmetic-answer-line" aria-hidden="true" />
          </div> : <p className="question-prompt">{prompt}</p>;
        })()}
        <fieldset className="exam-options" disabled={busy || Boolean(result) || remainingSeconds === 0}>
          <legend>Choose your answer</legend>
          {(q.question?.options ?? []).map((option, index) => <button key={index} type="button"
            className={"exam-option" + (answers[q.question_id] === option ? " selected" : "")}
            aria-pressed={answers[q.question_id] === option}
            onClick={() => void selectAnswer(q.question_id, option)}>
            <span className="option-letter">{String.fromCharCode(65 + index)}</span>{option}
          </button>)}
        </fieldset>
      </article>)}
      {saveStatus && <p className="form-hint" aria-live="polite">{saveStatus}</p>}
      {!result ? <button className="primary" type="button" disabled={busy} onClick={() => void submit()}>{remainingSeconds === 0 ? (busy ? "Auto-submitting…" : "Submit timed-out practice") : (busy ? "Saving…" : "Submit practice")}</button>
        : <section className="daily-practice-result" aria-live="polite">
        <button type="button" className="secondary" onClick={downloadDailyResultPdf}>{dailyResultLabels[language].downloadPdf}</button>
        <button type="button" className="secondary" onClick={() => void shareDailyResult()}>{dailyResultLabels[language].shareResult}</button>
        {shareStatus && <p className="form-hint" role="status">{shareStatus}</p>}
        <p className="form-success">Practice completed · Score: {result.score}/{result.total_marks}</p>
        <p className="form-hint">{dailyResultLabels[language].reviewNote}</p>
        <h4>{dailyResultLabels[language].answerReview}</h4>
        <ol className="daily-answer-review">{practice.questions.map(q => <li key={q.question_id}><span>Q{q.sequence_no}. {q.question?.question ?? "Question unavailable"}</span><strong>{answers[q.question_id] ?? dailyResultLabels[language].notAnswered}</strong></li>)}</ol>
        <div className="daily-result-breakdown"><span>{dailyResultLabels[language].answered}: {answeredCount}/{practice.questions.length}</span><span>{dailyResultLabels[language].unanswered}: {practice.questions.length-answeredCount}</span><span>{dailyResultLabels[language].reviewed}: {Object.values(reviewFlags).filter(Boolean).length}</span></div>
        <div className="daily-result-score"><strong>{Math.round(result.score / Math.max(1,result.total_marks) * 100)}%</strong><span>{dailyResultLabels[language].accuracy}</span></div>
        <div className="learning-progress-track" role="progressbar" aria-label={dailyResultLabels[language].accuracy} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(result.score / Math.max(1,result.total_marks) * 100)}><i style={{width:Math.max(0,Math.min(100,Math.round(result.score / Math.max(1,result.total_marks) * 100)))+"%"}}/></div>
        <p>{result.score / Math.max(1,result.total_marks) >= 0.9 ? dailyResultLabels[language].excellent : result.score / Math.max(1,result.total_marks) >= 0.7 ? dailyResultLabels[language].good : result.score / Math.max(1,result.total_marks) >= 0.5 ? dailyResultLabels[language].practice : dailyResultLabels[language].keepGoing}</p>
      </section>}
    </>}
    {error && <p role="alert" className="form-error">{error}</p>}
  </section>;
}


type GuardianPracticeSummary = { registration_id:string; student_name:string; public_registration_id:string; completed_practices:number; practice_days:number; average_percent:number; best_score:number; best_total:number; recent:Array<{date:string;score:number;total:number;percent:number}> };
type GuardianWeakArea = { registration_id:string; operation:string; attempted:number; correct:number; incorrect:number; accuracy:number };
type PracticeProgress = {
  completed_practices: number; average_percent: number; best_score: number;
  best_total: number; practice_days: number;
  recent: Array<{date:string;score:number;total:number;percent:number;status:string;submitted_at:string|null}>;
};

type PracticeWeakArea = { operation:string; attempted:number; correct:number; incorrect:number; accuracy:number };

const learningLabels: Record<Language, Record<string,string>> = {
 en:{journey:"YOUR LEARNING JOURNEY",title:"Personal Learning Dashboard",subtitle:"Daily practice results and milestones · latest 30 records",refresh:"Refresh",loading:"Loading your progress securely…",completed:"Completed practices",days:"Practice days",average:"Average score",best:"Best score",milestones:"Achievement milestones",first:"First Step",firstDesc:"Complete your first daily practice",consistency:"Consistency",consistencyDesc:"Complete 5 practice days",dedicated:"Dedicated Learner",dedicatedDesc:"Complete 10 practice sessions",perfect:"Perfect Practice",perfectDesc:"Achieve a 100% practice score",earned:"Earned",progress:"In progress",history:"Recent practice history",empty:"No completed practice yet. Start today's practice to begin your learning record.",disclaimer:"Practice milestones are learning achievements, not official competition ranks or certificate eligibility.",guardianTitle:"Student learning progress",guardianNote:"Progress summary for students linked to your Guardian account only. This is not an official competition result.",recent:"Recent practice",noPractice:"No completed practice yet."},
 ta:{journey:"உங்கள் கற்றல் பயணம்",title:"தனிப்பட்ட கற்றல் முன்னேற்றம்",subtitle:"தினசரி பயிற்சி முடிவுகள் · சமீபத்திய 30 பதிவுகள்",refresh:"புதுப்பி",loading:"முன்னேற்றம் பாதுகாப்பாக ஏற்றப்படுகிறது…",completed:"முடித்த பயிற்சிகள்",days:"பயிற்சி நாட்கள்",average:"சராசரி மதிப்பெண்",best:"சிறந்த மதிப்பெண்",milestones:"சாதனை நிலைகள்",first:"முதல் படி",firstDesc:"முதல் தினசரி பயிற்சியை முடிக்கவும்",consistency:"தொடர்ச்சி",consistencyDesc:"5 நாட்கள் பயிற்சி செய்யவும்",dedicated:"அர்ப்பணிப்பு பயிற்சியாளர்",dedicatedDesc:"10 பயிற்சிகளை முடிக்கவும்",perfect:"முழுமையான பயிற்சி",perfectDesc:"100% மதிப்பெண் பெறவும்",earned:"பெற்றது",progress:"முன்னேற்றத்தில்",history:"சமீபத்திய பயிற்சி வரலாறு",empty:"இன்னும் பயிற்சி முடிக்கப்படவில்லை. இன்றைய பயிற்சியைத் தொடங்குங்கள்.",disclaimer:"இவை பயிற்சி சாதனைகள் மட்டுமே; அதிகாரப்பூர்வ போட்டி தரவரிசை அல்லது சான்றிதழ் தகுதி அல்ல.",guardianTitle:"மாணவர் கற்றல் முன்னேற்றம்",guardianNote:"உங்கள் பாதுகாவலர் கணக்குடன் இணைக்கப்பட்ட மாணவர்களின் பயிற்சி விவரங்கள் மட்டுமே. இது அதிகாரப்பூர்வ போட்டி முடிவு அல்ல.",recent:"சமீபத்திய பயிற்சி",noPractice:"இன்னும் பயிற்சி முடிக்கப்படவில்லை."},
 hi:{journey:"आपकी सीखने की यात्रा",title:"व्यक्तिगत प्रगति डैशबोर्ड",subtitle:"दैनिक अभ्यास · नवीनतम 30 रिकॉर्ड",refresh:"रीफ्रेश",loading:"प्रगति सुरक्षित रूप से लोड हो रही है…",completed:"पूरे किए अभ्यास",days:"अभ्यास के दिन",average:"औसत अंक",best:"सर्वश्रेष्ठ अंक",milestones:"उपलब्धि स्तर",first:"पहला कदम",firstDesc:"पहला दैनिक अभ्यास पूरा करें",consistency:"निरंतरता",consistencyDesc:"5 दिन अभ्यास करें",dedicated:"समर्पित विद्यार्थी",dedicatedDesc:"10 अभ्यास पूरे करें",perfect:"परफेक्ट अभ्यास",perfectDesc:"100% अंक प्राप्त करें",earned:"प्राप्त",progress:"जारी",history:"हाल के अभ्यास",empty:"अभी कोई अभ्यास पूरा नहीं हुआ है। आज का अभ्यास शुरू करें।",disclaimer:"ये अभ्यास उपलब्धियाँ हैं, आधिकारिक प्रतियोगिता रैंक या प्रमाणपत्र पात्रता नहीं।",guardianTitle:"विद्यार्थी की प्रगति",guardianNote:"केवल आपके Guardian खाते से जुड़े विद्यार्थियों की प्रगति। यह आधिकारिक प्रतियोगिता परिणाम नहीं है।",recent:"हाल का अभ्यास",noPractice:"अभी कोई अभ्यास पूरा नहीं हुआ है।"},
 te:{journey:"మీ అభ్యాస ప్రయాణం",title:"వ్యక్తిగత అభ్యాస డ్యాష్‌బోర్డ్",subtitle:"రోజువారీ అభ్యాస ఫలితాలు · తాజా 30 రికార్డులు",refresh:"రిఫ్రెష్",loading:"మీ పురోగతి సురక్షితంగా లోడ్ అవుతోంది…",completed:"పూర్తి చేసిన అభ్యాసాలు",days:"అభ్యాస రోజులు",average:"సగటు స్కోరు",best:"ఉత్తమ స్కోరు",milestones:"సాధన స్థాయిలు",first:"మొదటి అడుగు",firstDesc:"మొదటి రోజువారీ అభ్యాసాన్ని పూర్తి చేయండి",consistency:"నిరంతరత",consistencyDesc:"5 రోజులు అభ్యాసం చేయండి",dedicated:"అంకితభావం గల విద్యార్థి",dedicatedDesc:"10 అభ్యాసాలను పూర్తి చేయండి",perfect:"పర్ఫెక్ట్ అభ్యాసం",perfectDesc:"100% స్కోరు సాధించండి",earned:"సాధించారు",progress:"కొనసాగుతోంది",history:"ఇటీవలి అభ్యాస చరిత్ర",empty:"ఇంకా అభ్యాసం పూర్తి కాలేదు. ఈరోజు అభ్యాసం ప్రారంభించండి.",disclaimer:"ఇవి అభ్యాస విజయాలు మాత్రమే; అధికారిక పోటీ ర్యాంక్ లేదా సర్టిఫికేట్ అర్హత కాదు.",guardianTitle:"విద్యార్థి అభ్యాస పురోగతి",guardianNote:"మీ Guardian ఖాతాకు అనుసంధానమైన విద్యార్థుల పురోగతి మాత్రమే. ఇది అధికారిక పోటీ ఫలితం కాదు.",recent:"ఇటీవలి అభ్యాసం",noPractice:"ఇంకా అభ్యాసం పూర్తి కాలేదు."},
 kn:{journey:"ನಿಮ್ಮ ಕಲಿಕೆಯ ಪ್ರಯಾಣ",title:"ವೈಯಕ್ತಿಕ ಕಲಿಕಾ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",subtitle:"ದೈನಂದಿನ ಅಭ್ಯಾಸ ಫಲಿತಾಂಶಗಳು · ಇತ್ತೀಚಿನ 30 ದಾಖಲೆಗಳು",refresh:"ರಿಫ್ರೆಶ್",loading:"ನಿಮ್ಮ ಪ್ರಗತಿಯನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ…",completed:"ಪೂರ್ಣಗೊಂಡ ಅಭ್ಯಾಸಗಳು",days:"ಅಭ್ಯಾಸದ ದಿನಗಳು",average:"ಸರಾಸರಿ ಅಂಕ",best:"ಅತ್ಯುತ್ತಮ ಅಂಕ",milestones:"ಸಾಧನೆಯ ಹಂತಗಳು",first:"ಮೊದಲ ಹೆಜ್ಜೆ",firstDesc:"ಮೊದಲ ದೈನಂದಿನ ಅಭ್ಯಾಸ ಪೂರ್ಣಗೊಳಿಸಿ",consistency:"ನಿರಂತರತೆ",consistencyDesc:"5 ದಿನ ಅಭ್ಯಾಸ ಮಾಡಿ",dedicated:"ನಿಷ್ಠಾವಂತ ಕಲಿಯುವವರು",dedicatedDesc:"10 ಅಭ್ಯಾಸಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ",perfect:"ಪರಿಪೂರ್ಣ ಅಭ್ಯಾಸ",perfectDesc:"100% ಅಂಕ ಗಳಿಸಿ",earned:"ಗಳಿಸಲಾಗಿದೆ",progress:"ಪ್ರಗತಿಯಲ್ಲಿದೆ",history:"ಇತ್ತೀಚಿನ ಅಭ್ಯಾಸ ಇತಿಹಾಸ",empty:"ಇನ್ನೂ ಅಭ್ಯಾಸ ಪೂರ್ಣಗೊಂಡಿಲ್ಲ. ಇಂದಿನ ಅಭ್ಯಾಸ ಪ್ರಾರಂಭಿಸಿ.",disclaimer:"ಇವು ಕಲಿಕಾ ಸಾಧನೆಗಳು ಮಾತ್ರ; ಅಧಿಕೃತ ಸ್ಪರ್ಧಾ ರ‍್ಯಾಂಕ್ ಅಥವಾ ಪ್ರಮಾಣಪತ್ರ ಅರ್ಹತೆ ಅಲ್ಲ.",guardianTitle:"ವಿದ್ಯಾರ್ಥಿ ಕಲಿಕಾ ಪ್ರಗತಿ",guardianNote:"ನಿಮ್ಮ Guardian ಖಾತೆಗೆ ಲಿಂಕ್ ಆಗಿರುವ ವಿದ್ಯಾರ್ಥಿಗಳ ಪ್ರಗತಿ ಮಾತ್ರ. ಇದು ಅಧಿಕೃತ ಸ್ಪರ್ಧಾ ಫಲಿತಾಂಶವಲ್ಲ.",recent:"ಇತ್ತೀಚಿನ ಅಭ್ಯಾಸ",noPractice:"ಇನ್ನೂ ಅಭ್ಯಾಸ ಪೂರ್ಣಗೊಂಡಿಲ್ಲ."},
 ml:{journey:"നിങ്ങളുടെ പഠനയാത്ര",title:"വ്യക്തിഗത പഠന ഡാഷ്ബോർഡ്",subtitle:"ദൈനംദിന പരിശീലന ഫലങ്ങൾ · ഏറ്റവും പുതിയ 30 രേഖകൾ",refresh:"പുതുക്കുക",loading:"നിങ്ങളുടെ പുരോഗതി സുരക്ഷിതമായി ലോഡ് ചെയ്യുന്നു…",completed:"പൂർത്തിയാക്കിയ പരിശീലനങ്ങൾ",days:"പരിശീലന ദിവസങ്ങൾ",average:"ശരാശരി സ്കോർ",best:"മികച്ച സ്കോർ",milestones:"നേട്ടങ്ങളുടെ ഘട്ടങ്ങൾ",first:"ആദ്യ ചുവട്",firstDesc:"ആദ്യ ദൈനംദിന പരിശീലനം പൂർത്തിയാക്കുക",consistency:"തുടർച്ച",consistencyDesc:"5 ദിവസം പരിശീലിക്കുക",dedicated:"അർപ്പണബോധമുള്ള പഠിതാവ്",dedicatedDesc:"10 പരിശീലനങ്ങൾ പൂർത്തിയാക്കുക",perfect:"മികച്ച പരിശീലനം",perfectDesc:"100% സ്കോർ നേടുക",earned:"നേടി",progress:"പുരോഗതിയിൽ",history:"സമീപകാല പരിശീലന ചരിത്രം",empty:"ഇതുവരെ പരിശീലനം പൂർത്തിയാക്കിയിട്ടില്ല. ഇന്നത്തെ പരിശീലനം ആരംഭിക്കുക.",disclaimer:"ഇവ പഠന നേട്ടങ്ങൾ മാത്രമാണ്; ഔദ്യോഗിക മത്സര റാങ്കോ സർട്ടിഫിക്കറ്റ് യോഗ്യതയോ അല്ല.",guardianTitle:"വിദ്യാർത്ഥിയുടെ പഠന പുരോഗതി",guardianNote:"നിങ്ങളുടെ Guardian അക്കൗണ്ടുമായി ബന്ധിപ്പിച്ച വിദ്യാർത്ഥികളുടെ പുരോഗതി മാത്രം. ഇത് ഔദ്യോഗിക മത്സരഫലമല്ല.",recent:"സമീപകാല പരിശീലനം",noPractice:"ഇതുവരെ പരിശീലനം പൂർത്തിയാക്കിയിട്ടില്ല."}
};

const performanceInsightLabels: Record<Language, {title:string; improving:string; steady:string; focus:string; strong:string; insufficient:string}> = {
 en:{title:"Performance insight",improving:"Your recent scores are improving. Keep daily practice going.",steady:"Your scores are steady. Improve accuracy before increasing speed.",focus:"Your recent scores show room to improve. Review methods and practise carefully.",strong:"Excellent consistency. Keep challenging yourself daily.",insufficient:"Complete at least 3 practices to unlock performance insights."},
 ta:{title:"செயல்திறன் பார்வை",improving:"சமீபத்திய மதிப்பெண்கள் உயர்கின்றன. தினசரி பயிற்சியைத் தொடருங்கள்.",steady:"மதிப்பெண்கள் நிலையாக உள்ளன. வேகத்திற்கு முன் துல்லியத்தை மேம்படுத்துங்கள்.",focus:"மேம்படுத்த வாய்ப்பு உள்ளது. கணக்கிடும் முறைகளை மீண்டும் பயிற்சி செய்யுங்கள்.",strong:"சிறந்த தொடர்ச்சி. தினசரி பயிற்சியைத் தொடருங்கள்.",insufficient:"செயல்திறன் பார்வைக்கு குறைந்தது 3 பயிற்சிகளை முடிக்கவும்."},
 hi:{title:"प्रदर्शन जानकारी",improving:"हाल के अंक बेहतर हो रहे हैं। दैनिक अभ्यास जारी रखें।",steady:"अंक स्थिर हैं। गति से पहले सटीकता सुधारें।",focus:"सुधार की गुंजाइश है। हल करने की विधियों का अभ्यास करें।",strong:"बहुत अच्छी निरंतरता। रोज़ अभ्यास जारी रखें।",insufficient:"प्रदर्शन जानकारी के लिए कम से कम 3 अभ्यास पूरे करें।"},
 te:{title:"పనితీరు విశ్లేషణ",improving:"ఇటీవలి స్కోర్లు మెరుగవుతున్నాయి. రోజువారీ అభ్యాసం కొనసాగించండి.",steady:"స్కోర్లు స్థిరంగా ఉన్నాయి. వేగం కంటే ఖచ్చితత్వాన్ని మెరుగుపరచండి.",focus:"మెరుగుదలకు అవకాశం ఉంది. పరిష్కార పద్ధతులను అభ్యసించండి.",strong:"చాలా మంచి స్థిరత్వం. రోజువారీ అభ్యాసం కొనసాగించండి.",insufficient:"కనీసం 3 అభ్యాసాలు పూర్తి చేయండి."},
 kn:{title:"ಕಾರ್ಯಕ್ಷಮತೆ ಒಳನೋಟ",improving:"ಇತ್ತೀಚಿನ ಅಂಕಗಳು ಸುಧಾರಿಸುತ್ತಿವೆ. ದೈನಂದಿನ ಅಭ್ಯಾಸ ಮುಂದುವರಿಸಿ.",steady:"ಅಂಕಗಳು ಸ್ಥಿರವಾಗಿವೆ. ವೇಗಕ್ಕಿಂತ ನಿಖರತೆಯನ್ನು ಸುಧಾರಿಸಿ.",focus:"ಸುಧಾರಣೆಗೆ ಅವಕಾಶವಿದೆ. ಪರಿಹಾರ ವಿಧಾನಗಳನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ.",strong:"ಅತ್ಯುತ್ತಮ ಸ್ಥಿರತೆ. ಪ್ರತಿದಿನ ಅಭ್ಯಾಸ ಮುಂದುವರಿಸಿ.",insufficient:"ಕನಿಷ್ಠ 3 ಅಭ್ಯಾಸಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ."},
 ml:{title:"പ്രകടന അവലോകനം",improving:"സമീപകാല സ്കോറുകൾ മെച്ചപ്പെടുന്നു. ദിവസേന പരിശീലനം തുടരുക.",steady:"സ്കോറുകൾ സ്ഥിരമാണ്. വേഗത്തിന് മുമ്പ് കൃത്യത മെച്ചപ്പെടുത്തുക.",focus:"മെച്ചപ്പെടുത്താൻ അവസരമുണ്ട്. പരിഹാരരീതികൾ പരിശീലിക്കുക.",strong:"മികച്ച സ്ഥിരത. ദിവസേന പരിശീലനം തുടരുക.",insufficient:"കുറഞ്ഞത് 3 പരിശീലനങ്ങൾ പൂർത്തിയാക്കുക."}
};

const weakAreaLabels: Record<Language, {title:string;subtitle:string;empty:string;correct:string;incorrect:string;addition:string;subtraction:string;multiplication:string;division:string}> = {
 en:{title:"Topic-wise accuracy",subtitle:"Based on submitted daily practice questions",empty:"Complete a daily practice to see your operation-wise accuracy.",correct:"Correct",incorrect:"Incorrect",addition:"Addition",subtraction:"Subtraction",multiplication:"Multiplication",division:"Division"},
 ta:{title:"கணக்குப் பிரிவு வாரியான துல்லியம்",subtitle:"முடிக்கப்பட்ட தினசரி பயிற்சி விடைகளின் அடிப்படையில்",empty:"பிரிவு வாரியான துல்லியத்தைப் பார்க்க தினசரி பயிற்சியை முடிக்கவும்.",correct:"சரி",incorrect:"தவறு",addition:"கூட்டல்",subtraction:"கழித்தல்",multiplication:"பெருக்கல்",division:"வகுத்தல்"},
 hi:{title:"विषय-वार सटीकता",subtitle:"पूरे किए गए दैनिक अभ्यास के आधार पर",empty:"विषय-वार सटीकता देखने के लिए दैनिक अभ्यास पूरा करें।",correct:"सही",incorrect:"गलत",addition:"जोड़",subtraction:"घटाव",multiplication:"गुणा",division:"भाग"},
 te:{title:"విభాగాల వారీ ఖచ్చితత్వం",subtitle:"పూర్తి చేసిన రోజువారీ అభ్యాస ప్రశ్నల ఆధారంగా",empty:"విభాగాల వారీ ఖచ్చితత్వం కోసం రోజువారీ అభ్యాసం పూర్తి చేయండి.",correct:"సరైనవి",incorrect:"తప్పులు",addition:"కూడిక",subtraction:"తీసివేత",multiplication:"గుణకారం",division:"భాగహారం"},
 kn:{title:"ವಿಭಾಗವಾರು ನಿಖರತೆ",subtitle:"ಪೂರ್ಣಗೊಂಡ ದೈನಂದಿನ ಅಭ್ಯಾಸದ ಆಧಾರದಲ್ಲಿ",empty:"ವಿಭಾಗವಾರು ನಿಖರತೆ ನೋಡಲು ದೈನಂದಿನ ಅಭ್ಯಾಸ ಪೂರ್ಣಗೊಳಿಸಿ.",correct:"ಸರಿ",incorrect:"ತಪ್ಪು",addition:"ಸಂಕಲನ",subtraction:"ವ್ಯವಕಲನ",multiplication:"ಗುಣಾಕಾರ",division:"ಭಾಗಾಕಾರ"},
 ml:{title:"വിഭാഗം തിരിച്ചുള്ള കൃത്യത",subtitle:"പൂർത്തിയാക്കിയ ദൈനംദിന പരിശീലനത്തിന്റെ അടിസ്ഥാനത്തിൽ",empty:"വിഭാഗം തിരിച്ചുള്ള കൃത്യത കാണാൻ ദൈനംദിന പരിശീലനം പൂർത്തിയാക്കുക.",correct:"ശരി",incorrect:"തെറ്റ്",addition:"സങ്കലനം",subtraction:"വ്യവകലനം",multiplication:"ഗുണനം",division:"ഹരണം"}
};
const operationGoalLabels:Record<Language,{title:string;target:string;done:string;remaining:string;empty:string;note:string}>={
 en:{title:"Personal topic accuracy goal",target:"Target: reach 80% accuracy in your focus topic",done:"80% target reached!",remaining:"percentage points to reach 80%",empty:"Complete more practice to set a topic goal.",note:"Based on submitted answers; a learning target, not an exam requirement."},
 ta:{title:"தனிப்பட்ட கணக்குப் பிரிவு இலக்கு",target:"இலக்கு: கவனிக்க வேண்டிய பிரிவில் 80% துல்லியம்",done:"80% இலக்கை அடைந்துவிட்டீர்கள்!",remaining:"80% அடைய இன்னும் சதவீதப் புள்ளிகள்",empty:"பிரிவு இலக்கை அமைக்க மேலும் பயிற்சி செய்யவும்.",note:"முடிக்கப்பட்ட விடைகளின் அடிப்படையில்; இது கற்றல் இலக்கு மட்டுமே."},
 hi:{title:"व्यक्तिगत विषय सटीकता लक्ष्य",target:"लक्ष्य: चुने गए विषय में 80% सटीकता",done:"80% लक्ष्य प्राप्त!",remaining:"80% तक पहुँचने के लिए प्रतिशत अंक बाकी",empty:"विषय लक्ष्य बनाने के लिए और अभ्यास करें।",note:"जमा किए गए उत्तरों पर आधारित सीखने का लक्ष्य; परीक्षा की शर्त नहीं।"},
 te:{title:"వ్యక్తిగత విభాగ ఖచ్చితత్వ లక్ష్యం",target:"లక్ష్యం: ఎంచుకున్న విభాగంలో 80% ఖచ్చితత్వం",done:"80% లక్ష్యాన్ని చేరుకున్నారు!",remaining:"80% చేరుకోవడానికి శాతం పాయింట్లు మిగిలి ఉన్నాయి",empty:"విభాగ లక్ష్యం కోసం మరింత అభ్యాసం చేయండి.",note:"సమర్పించిన సమాధానాల ఆధారంగా; ఇది అభ్యాస లక్ష్యం మాత్రమే."},
 kn:{title:"ವೈಯಕ್ತಿಕ ವಿಷಯ ನಿಖರತೆ ಗುರಿ",target:"ಗುರಿ: ಆಯ್ದ ವಿಭಾಗದಲ್ಲಿ 80% ನಿಖರತೆ",done:"80% ಗುರಿ ತಲುಪಲಾಗಿದೆ!",remaining:"80% ತಲುಪಲು ಶೇಕಡಾವಾರು ಅಂಕಗಳು ಬಾಕಿ",empty:"ವಿಷಯದ ಗುರಿಗಾಗಿ ಇನ್ನಷ್ಟು ಅಭ್ಯಾಸ ಮಾಡಿ.",note:"ಸಲ್ಲಿಸಿದ ಉತ್ತರಗಳ ಆಧಾರಿತ ಕಲಿಕೆಯ ಗುರಿ ಮಾತ್ರ."},
 ml:{title:"വ്യക്തിഗത വിഷയ കൃത്യതാ ലക്ഷ്യം",target:"ലക്ഷ്യം: തിരഞ്ഞെടുത്ത വിഷയത്തിൽ 80% കൃത്യത",done:"80% ലക്ഷ്യം നേടി!",remaining:"80% എത്താൻ ശതമാന പോയിന്റുകൾ ബാക്കി",empty:"വിഷയലക്ഷ്യത്തിനായി കൂടുതൽ പരിശീലിക്കുക.",note:"സമർപ്പിച്ച ഉത്തരങ്ങളെ അടിസ്ഥാനമാക്കിയ പഠനലക്ഷ്യം മാത്രം."}
};
function OperationAccuracyGoal({areas,language}:{areas:PracticeWeakArea[];language:Language}) {
 const labels=operationGoalLabels[language];
 if(!areas.length)return <article className="info-card learning-insight"><h4>{labels.title}</h4><p>{labels.empty}</p></article>;
 const weakest=[...areas].sort((a,b)=>a.accuracy-b.accuracy)[0],op=weakest.operation as "addition"|"subtraction"|"multiplication"|"division",remaining=Math.max(0,80-weakest.accuracy);
 return <section className="practice-calendar"><h4>{labels.title} · {weakAreaLabels[language][op]??weakest.operation}</h4><small>{labels.target}</small><div className="weekly-goal-head"><strong>{weakest.accuracy}%</strong><strong>80%</strong></div><div className="learning-progress-track"><i style={{width:Math.max(0,Math.min(100,weakest.accuracy/80*100))+"%"}}/></div><p>{remaining===0?labels.done:remaining+" "+labels.remaining}</p><small>{labels.note}</small></section>;
}
const focusPlanLabels:Record<Language,{title:string;empty:string;tip:Record<"addition"|"subtraction"|"multiplication"|"division",string>}>={
 en:{title:"Your next learning focus",empty:"Complete more practice questions to unlock a personal focus tip.",tip:{addition:"Practise carrying and place-value addition in short, accurate sets.",subtraction:"Slow down on borrowing and check each place value before selecting.",multiplication:"Revise multiplication facts, then practise multi-digit products step by step.",division:"Practise division facts and verify each quotient with multiplication."}},
 ta:{title:"அடுத்த கற்றல் கவனம்",empty:"தனிப்பட்ட பயிற்சி ஆலோசனை பெற மேலும் பயிற்சிகளை முடிக்கவும்.",tip:{addition:"இடமதிப்பு மற்றும் கைமாற்றுக் கூட்டலைச் சிறிய தொகுதிகளாகப் பயிற்சி செய்யவும்.",subtraction:"கடன் பெறும் கழித்தலில் ஒவ்வொரு இலக்கின் இடமதிப்பையும் சரிபார்க்கவும்.",multiplication:"பெருக்கல் வாய்ப்பாடுகளை மீண்டும் பயிற்சி செய்து, படிப்படியாகக் கணக்கிடவும்.",division:"வகுத்தல் வாய்ப்பாடுகளைப் பயிற்சி செய்து, பெருக்கல் மூலம் விடையைச் சரிபார்க்கவும்."}},
 hi:{title:"आपका अगला सीखने का लक्ष्य",empty:"व्यक्तिगत सुझाव पाने के लिए अधिक अभ्यास पूरा करें।",tip:{addition:"स्थान-मूल्य और कैरी वाले जोड़ का छोटे सटीक समूहों में अभ्यास करें।",subtraction:"उधार वाले घटाव में हर स्थान-मूल्य जाँचें।",multiplication:"पहाड़े दोहराएँ और बहु-अंकीय गुणा चरणों में करें।",division:"भाग के तथ्यों का अभ्यास करें और गुणा से उत्तर जाँचें।"}},
 te:{title:"మీ తదుపరి అభ్యాస దృష్టి",empty:"వ్యక్తిగత సూచన కోసం మరిన్ని అభ్యాస ప్రశ్నలు పూర్తి చేయండి.",tip:{addition:"స్థాన విలువ, క్యారీ కూడికను చిన్న భాగాలుగా ఖచ్చితంగా సాధన చేయండి.",subtraction:"అప్పు తీసుకునే తీసివేతలో ప్రతి స్థాన విలువను తనిఖీ చేయండి.",multiplication:"గుణకార పట్టికలను పునశ్చరణ చేసి పెద్ద గుణకారాలను దశలవారీగా చేయండి.",division:"భాగహార పట్టికలను సాధన చేసి గుణకారంతో సమాధానాన్ని తనిఖీ చేయండి."}},
 kn:{title:"ನಿಮ್ಮ ಮುಂದಿನ ಕಲಿಕಾ ಗಮನ",empty:"ವೈಯಕ್ತಿಕ ಸಲಹೆಗಾಗಿ ಇನ್ನಷ್ಟು ಅಭ್ಯಾಸ ಪ್ರಶ್ನೆಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ.",tip:{addition:"ಸ್ಥಾನಮೌಲ್ಯ ಮತ್ತು ಕ್ಯಾರಿ ಸೇರ್ಪಡೆಯನ್ನು ಸಣ್ಣ ಗುಂಪುಗಳಲ್ಲಿ ಅಭ್ಯಾಸ ಮಾಡಿ.",subtraction:"ಕಡಿತದಲ್ಲಿ ಸಾಲ ಪಡೆಯುವಾಗ ಪ್ರತಿ ಸ್ಥಾನಮೌಲ್ಯವನ್ನು ಪರಿಶೀಲಿಸಿ.",multiplication:"ಗುಣಾಕಾರ ಪಟ್ಟಿಗಳನ್ನು ಪುನರಾವರ್ತಿಸಿ, ದೊಡ್ಡ ಗುಣಾಕಾರವನ್ನು ಹಂತವಾಗಿ ಮಾಡಿ.",division:"ಭಾಗಾಕಾರ ಪಟ್ಟಿಗಳನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ, ಗುಣಾಕಾರದಿಂದ ಉತ್ತರ ಪರಿಶೀಲಿಸಿ."}},
 ml:{title:"അടുത്ത പഠന ശ്രദ്ധ",empty:"വ്യക്തിഗത നിർദേശം ലഭിക്കാൻ കൂടുതൽ പരിശീലന ചോദ്യങ്ങൾ പൂർത്തിയാക്കുക.",tip:{addition:"സ്ഥാനമൂല്യവും കൈമാറ്റമുള്ള കൂട്ടലും ചെറിയ ഘട്ടങ്ങളായി പരിശീലിക്കുക.",subtraction:"കടം വാങ്ങിയുള്ള കുറവിൽ ഓരോ സ്ഥാനമൂല്യവും പരിശോധിക്കുക.",multiplication:"ഗുണനപ്പട്ടികകൾ ആവർത്തിച്ച് വലിയ ഗുണനങ്ങൾ ഘട്ടംഘട്ടമായി ചെയ്യുക.",division:"ഹരണപ്പട്ടികകൾ പരിശീലിച്ച് ഗുണനം ഉപയോഗിച്ച് ഉത്തരം പരിശോധിക്കുക."}}
};
const practiceCalendarLabels: Record<Language, string> = {
 en:"30-day practice calendar",ta:"30 நாள் பயிற்சி நாட்காட்டி",hi:"30-दिन अभ्यास कैलेंडर",
 te:"30 రోజుల అభ్యాస క్యాలెండర్",kn:"30 ದಿನಗಳ ಅಭ್ಯಾಸ ಕ್ಯಾಲೆಂಡರ್",ml:"30 ദിവസത്തെ പരിശീലന കലണ്ടർ"
};
function getPracticeCalendarDays(records: Array<{date:string;score:number;total:number;percent:number}>) {
 const byDate = new Map(records.map(item => [item.date,item]));
 const todayText = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const today = new Date(todayText + "T00:00:00Z");
 return Array.from({length:30},(_,index)=>{
  const date = new Date(today.getTime()-(29-index)*86400000).toISOString().slice(0,10);
  return {date,record:byDate.get(date) ?? null};
 });
}
const practiceStreakLabels: Record<Language,{streak:string;active:string}> = {
 en:{streak:"Current streak",active:"Active days · last 30"},ta:{streak:"தொடர் பயிற்சி நாட்கள்",active:"கடந்த 30 நாட்களில் பயிற்சி நாட்கள்"},
 hi:{streak:"वर्तमान अभ्यास क्रम",active:"पिछले 30 दिनों के सक्रिय दिन"},te:{streak:"ప్రస్తుత అభ్యాస పరంపర",active:"గత 30 రోజుల్లో అభ్యాస రోజులు"},
 kn:{streak:"ಪ್ರಸ್ತುತ ಅಭ್ಯಾಸ ಸರಣಿ",active:"ಕಳೆದ 30 ದಿನಗಳ ಅಭ್ಯಾಸ ದಿನಗಳು"},ml:{streak:"നിലവിലെ പരിശീലന തുടർച്ച",active:"കഴിഞ്ഞ 30 ദിവസത്തെ പരിശീലന ദിവസങ്ങൾ"}
};
const streakMilestoneLabels:Record<Language,{title:string;days:(n:number)=>string;earned:string}> = {
 en:{title:"Streak milestones",days:n=>n+"-day streak",earned:"Achieved"},
 ta:{title:"தொடர் பயிற்சி சாதனைகள்",days:n=>n+" நாள் தொடர் பயிற்சி",earned:"பெற்றது"},
 hi:{title:"अभ्यास क्रम उपलब्धियाँ",days:n=>n+" दिन का अभ्यास क्रम",earned:"प्राप्त"},
 te:{title:"అభ్యాస పరంపర మైలురాళ్లు",days:n=>n+" రోజుల పరంపర",earned:"సాధించారు"},
 kn:{title:"ಅಭ್ಯಾಸ ಸರಣಿ ಸಾಧನೆಗಳು",days:n=>n+" ದಿನಗಳ ಸರಣಿ",earned:"ಸಾಧಿಸಲಾಗಿದೆ"},
 ml:{title:"പരിശീലന തുടർച്ച നേട്ടങ്ങൾ",days:n=>n+" ദിവസത്തെ തുടർച്ച",earned:"നേടി"}
};
function getPracticeStreak(records: Array<{date:string}>) {
 const dates = new Set(records.map(item=>item.date));
 const todayText = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const today = new Date(todayText+"T00:00:00Z");
 let cursor = dates.has(todayText) ? today : new Date(today.getTime()-86400000);
 let streak = 0;
 while(dates.has(cursor.toISOString().slice(0,10))){streak++;cursor=new Date(cursor.getTime()-86400000);}
 const activeDays = Array.from({length:30},(_,index)=>new Date(today.getTime()-index*86400000).toISOString().slice(0,10)).filter(date=>dates.has(date)).length;
 return {streak,activeDays};
}

const weeklyGoalLabels:Record<Language,{title:string;target:string;complete:string;remaining:string;done:string;note:string}>={
 en:{title:"Weekly practice goal",target:"Suggested target · 5 practice days",complete:"days completed",remaining:"more days to reach this week's target",done:"Weekly goal achieved!",note:"A suggested learning goal, not a competition requirement."},
 ta:{title:"வாராந்திர பயிற்சி இலக்கு",target:"பரிந்துரைக்கப்பட்ட இலக்கு · 5 நாட்கள்",complete:"நாட்கள் முடிந்தது",remaining:"இந்த வார இலக்கை அடைய மேலும் நாட்கள்",done:"வார இலக்கு நிறைவு!",note:"இது பரிந்துரைக்கப்பட்ட பயிற்சி இலக்கு மட்டுமே; போட்டி விதிமுறை அல்ல."},
 hi:{title:"साप्ताहिक अभ्यास लक्ष्य",target:"सुझाया गया लक्ष्य · 5 अभ्यास दिन",complete:"दिन पूरे",remaining:"इस सप्ताह का लक्ष्य पाने के लिए और दिन",done:"साप्ताहिक लक्ष्य पूरा!",note:"यह केवल सुझाया गया सीखने का लक्ष्य है, प्रतियोगिता की शर्त नहीं।"},
 te:{title:"వారపు అభ్యాస లక్ష్యం",target:"సూచించిన లక్ష్యం · 5 రోజులు",complete:"రోజులు పూర్తయ్యాయి",remaining:"ఈ వారం లక్ష్యానికి ఇంకా రోజులు",done:"వారపు లక్ష్యం పూర్తయింది!",note:"ఇది సూచించిన అభ్యాస లక్ష్యం మాత్రమే; పోటీ నియమం కాదు."},
 kn:{title:"ವಾರದ ಅಭ್ಯಾಸ ಗುರಿ",target:"ಸೂಚಿಸಿದ ಗುರಿ · 5 ಅಭ್ಯಾಸ ದಿನಗಳು",complete:"ದಿನಗಳು ಪೂರ್ಣ",remaining:"ಈ ವಾರದ ಗುರಿಗೆ ಇನ್ನಷ್ಟು ದಿನಗಳು",done:"ವಾರದ ಗುರಿ ಸಾಧಿಸಲಾಗಿದೆ!",note:"ಇದು ಸೂಚಿಸಿದ ಕಲಿಕೆಯ ಗುರಿ ಮಾತ್ರ; ಸ್ಪರ್ಧೆಯ ನಿಯಮವಲ್ಲ."},
 ml:{title:"പ്രതിവാര പരിശീലന ലക്ഷ്യം",target:"നിർദ്ദേശിച്ച ലക്ഷ്യം · 5 ദിവസങ്ങൾ",complete:"ദിവസങ്ങൾ പൂർത്തിയായി",remaining:"ഈ ആഴ്ചയിലെ ലക്ഷ്യത്തിലെത്താൻ കൂടുതൽ ദിവസങ്ങൾ",done:"പ്രതിവാര ലക്ഷ്യം നേടി!",note:"ഇത് നിർദ്ദേശിച്ച പഠനലക്ഷ്യം മാത്രമാണ്; മത്സര നിബന്ധനയല്ല."}
};
const monthlyGoalLabels:Record<Language,{title:string;target:string;done:string;remaining:string;note:string}>={
 en:{title:"Monthly consistency goal",target:"Suggested target · 20 active practice days in 30 days",done:"Monthly goal achieved!",remaining:"more active days to reach this month's goal",note:"A suggested learning goal, not a competition requirement."},
 ta:{title:"மாதாந்திர தொடர்ச்சிப் பயிற்சி இலக்கு",target:"பரிந்துரைக்கப்பட்ட இலக்கு · 30 நாட்களில் 20 நாட்கள்",done:"மாத இலக்கு நிறைவு!",remaining:"மாத இலக்கை அடைய மேலும் பயிற்சி நாட்கள்",note:"இது பரிந்துரைக்கப்பட்ட பயிற்சி இலக்கு மட்டுமே; போட்டி விதிமுறை அல்ல."},
 hi:{title:"मासिक नियमित अभ्यास लक्ष्य",target:"सुझाया गया लक्ष्य · 30 दिनों में 20 सक्रिय दिन",done:"मासिक लक्ष्य पूरा!",remaining:"मासिक लक्ष्य तक पहुँचने के लिए और सक्रिय दिन",note:"यह सुझाया गया सीखने का लक्ष्य है, प्रतियोगिता की शर्त नहीं।"},
 te:{title:"నెలవారీ నిరంతర అభ్యాస లక్ష్యం",target:"సూచించిన లక్ష్యం · 30 రోజుల్లో 20 రోజులు",done:"నెలవారీ లక్ష్యం పూర్తయింది!",remaining:"నెలవారీ లక్ష్యానికి ఇంకా అభ్యాస రోజులు",note:"ఇది సూచించిన అభ్యాస లక్ష్యం మాత్రమే; పోటీ నియమం కాదు."},
 kn:{title:"ಮಾಸಿಕ ನಿರಂತರ ಅಭ್ಯಾಸ ಗುರಿ",target:"ಸೂಚಿಸಿದ ಗುರಿ · 30 ದಿನಗಳಲ್ಲಿ 20 ಸಕ್ರಿಯ ದಿನಗಳು",done:"ಮಾಸಿಕ ಗುರಿ ಸಾಧಿಸಲಾಗಿದೆ!",remaining:"ಮಾಸಿಕ ಗುರಿಗೆ ಇನ್ನಷ್ಟು ಅಭ್ಯಾಸ ದಿನಗಳು",note:"ಇದು ಸೂಚಿಸಿದ ಕಲಿಕೆಯ ಗುರಿ ಮಾತ್ರ; ಸ್ಪರ್ಧೆಯ ನಿಯಮವಲ್ಲ."},
 ml:{title:"പ്രതിമാസ സ്ഥിരമായ പരിശീലന ലക്ഷ്യം",target:"നിർദ്ദേശിച്ച ലക്ഷ്യം · 30 ദിവസത്തിൽ 20 സജീവ ദിവസങ്ങൾ",done:"മാസലക്ഷ്യം നേടി!",remaining:"മാസലക്ഷ്യത്തിലെത്താൻ കൂടുതൽ പരിശീലന ദിവസങ്ങൾ",note:"ഇത് നിർദ്ദേശിച്ച പഠനലക്ഷ്യം മാത്രമാണ്; മത്സര നിബന്ധനയല്ല."}
};
const weeklyReportLabels: Record<Language,{title:string;thisWeek:string;lastWeek:string;practices:string;average:string;change:string;notEnough:string;improved:string;declined:string;steady:string}> = {
 en:{title:"Weekly progress report",thisWeek:"Last 7 days",lastWeek:"Previous 7 days",practices:"Practices",average:"Average",change:"Weekly change",notEnough:"Complete more practices to compare two weeks.",improved:"Improved",declined:"Needs attention",steady:"Steady"},
 ta:{title:"வாராந்திர முன்னேற்ற அறிக்கை",thisWeek:"கடந்த 7 நாட்கள்",lastWeek:"அதற்கு முந்தைய 7 நாட்கள்",practices:"பயிற்சிகள்",average:"சராசரி",change:"வார மாற்றம்",notEnough:"இரண்டு வாரங்களை ஒப்பிட மேலும் பயிற்சிகளை முடிக்கவும்.",improved:"முன்னேற்றம்",declined:"கவனம் தேவை",steady:"நிலையான முன்னேற்றம்"},
 hi:{title:"साप्ताहिक प्रगति रिपोर्ट",thisWeek:"पिछले 7 दिन",lastWeek:"उससे पहले के 7 दिन",practices:"अभ्यास",average:"औसत",change:"साप्ताहिक बदलाव",notEnough:"दो सप्ताह की तुलना के लिए और अभ्यास पूरे करें.",improved:"सुधार",declined:"ध्यान आवश्यक",steady:"स्थिर"},
 te:{title:"వారపు పురోగతి నివేదిక",thisWeek:"గత 7 రోజులు",lastWeek:"అంతకుముందు 7 రోజులు",practices:"అభ్యాసాలు",average:"సగటు",change:"వారపు మార్పు",notEnough:"రెండు వారాలను పోల్చడానికి మరిన్ని అభ్యాసాలు పూర్తి చేయండి.",improved:"మెరుగుదల",declined:"శ్రద్ధ అవసరం",steady:"స్థిరంగా ఉంది"},
 kn:{title:"ವಾರದ ಪ್ರಗತಿ ವರದಿ",thisWeek:"ಕಳೆದ 7 ದಿನಗಳು",lastWeek:"ಅದಕ್ಕೂ ಹಿಂದಿನ 7 ದಿನಗಳು",practices:"ಅಭ್ಯಾಸಗಳು",average:"ಸರಾಸರಿ",change:"ವಾರದ ಬದಲಾವಣೆ",notEnough:"ಎರಡು ವಾರಗಳನ್ನು ಹೋಲಿಸಲು ಇನ್ನಷ್ಟು ಅಭ್ಯಾಸಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ.",improved:"ಸುಧಾರಣೆ",declined:"ಗಮನ ಅಗತ್ಯ",steady:"ಸ್ಥಿರವಾಗಿದೆ"},
 ml:{title:"പ്രതിവാര പുരോഗതി റിപ്പോർട്ട്",thisWeek:"കഴിഞ്ഞ 7 ദിവസം",lastWeek:"അതിന് മുമ്പുള്ള 7 ദിവസം",practices:"പരിശീലനങ്ങൾ",average:"ശരാശരി",change:"ആഴ്ചയിലെ മാറ്റം",notEnough:"രണ്ട് ആഴ്ചകൾ താരതമ്യം ചെയ്യാൻ കൂടുതൽ പരിശീലനങ്ങൾ പൂർത്തിയാക്കുക.",improved:"മെച്ചപ്പെട്ടു",declined:"ശ്രദ്ധ ആവശ്യമാണ്",steady:"സ്ഥിരം"}
};
const monthlyReportLabels: Record<Language,{title:string;range:string;practices:string;activeDays:string;streak:string;average:string;best:string;history:string;empty:string}> = {
 en:{title:"Monthly progress report",range:"Last 30 days",practices:"Completed practices",activeDays:"Active days",streak:"Current streak",average:"Average accuracy",best:"Best accuracy",history:"Practice history",empty:"No submitted practice in this 30-day period."},
 ta:{title:"மாதாந்திர முன்னேற்ற அறிக்கை",range:"கடந்த 30 நாட்கள்",practices:"முடித்த பயிற்சிகள்",activeDays:"பயிற்சி செய்த நாட்கள்",streak:"தற்போதைய தொடர் நாட்கள்",average:"சராசரி துல்லியம்",best:"சிறந்த துல்லியம்",history:"பயிற்சி விவரங்கள்",empty:"இந்த 30 நாட்களில் பயிற்சி பதிவுகள் இல்லை."},
 hi:{title:"मासिक प्रगति रिपोर्ट",range:"पिछले 30 दिन",practices:"पूरे किए अभ्यास",activeDays:"सक्रिय दिन",streak:"वर्तमान अभ्यास क्रम",average:"औसत सटीकता",best:"सर्वश्रेष्ठ सटीकता",history:"अभ्यास इतिहास",empty:"इस 30-दिन की अवधि में कोई अभ्यास दर्ज नहीं है।"},
 te:{title:"నెలవారీ పురోగతి నివేదిక",range:"గత 30 రోజులు",practices:"పూర్తి చేసిన అభ్యాసాలు",activeDays:"సక్రియ రోజులు",streak:"ప్రస్తుత పరంపర",average:"సగటు ఖచ్చితత్వం",best:"ఉత్తమ ఖచ్చితత్వం",history:"అభ్యాస చరిత్ర",empty:"ఈ 30 రోజుల వ్యవధిలో అభ్యాసాలు నమోదు కాలేదు."},
 kn:{title:"ಮಾಸಿಕ ಪ್ರಗತಿ ವರದಿ",range:"ಕಳೆದ 30 ದಿನಗಳು",practices:"ಪೂರ್ಣಗೊಳಿಸಿದ ಅಭ್ಯಾಸಗಳು",activeDays:"ಸಕ್ರಿಯ ದಿನಗಳು",streak:"ಪ್ರಸ್ತುತ ಸರಣಿ",average:"ಸರಾಸರಿ ನಿಖರತೆ",best:"ಅತ್ಯುತ್ತಮ ನಿಖರತೆ",history:"ಅಭ್ಯಾಸ ಇತಿಹಾಸ",empty:"ಈ 30 ದಿನಗಳಲ್ಲಿ ಯಾವುದೇ ಅಭ್ಯಾಸ ದಾಖಲಾಗಿಲ್ಲ."},
 ml:{title:"മാസിക പുരോഗതി റിപ്പോർട്ട്",range:"കഴിഞ്ഞ 30 ദിവസം",practices:"പൂർത്തിയാക്കിയ പരിശീലനങ്ങൾ",activeDays:"സജീവ ദിവസങ്ങൾ",streak:"നിലവിലെ തുടർച്ച",average:"ശരാശരി കൃത്യത",best:"മികച്ച കൃത്യത",history:"പരിശീലന ചരിത്രം",empty:"ഈ 30 ദിവസങ്ങളിൽ പരിശീലനം രേഖപ്പെടുത്തിയിട്ടില്ല."}
};
function getMonthlyPracticeSummary(records:Array<{date:string;score:number;total:number;percent:number}>) {
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const end=Date.parse(today+"T00:00:00Z");
 const items=records.filter(item=>{const d=Date.parse(item.date+"T00:00:00Z");return d>=end-29*86400000&&d<=end;}).sort((a,b)=>b.date.localeCompare(a.date));
 const average=items.length?Math.round(items.reduce((sum,item)=>sum+Number(item.percent||0),0)/items.length):null;
 return {items,count:items.length,activeDays:new Set(items.map(item=>item.date)).size,average,best:items.length?Math.max(...items.map(item=>Number(item.percent||0))):null};
}
function downloadGuardianMonthlyPdf(student:{student_name:string;public_registration_id:string;recent:Array<{date:string;score:number;total:number;percent:number}>},language:Language) {
 const report=getMonthlyPracticeSummary(student.recent),L=monthlyReportLabels[language];
 const esc=(value:unknown)=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char] as string));
 const rows=report.items.map(item=>"<tr><td>"+esc(item.date)+"</td><td>"+esc(item.score)+" / "+esc(item.total)+"</td><td>"+esc(item.percent)+"%</td></tr>").join("");
 const html="<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>"+esc(L.title)+"</title><style>body{font-family:Arial,'Noto Sans Tamil',sans-serif;color:#172033;padding:28px;max-width:760px;margin:auto}h1{font-size:22px}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.metric{border:1px solid #d8dee8;border-radius:10px;padding:12px}.metric b{display:block;font-size:22px;margin-top:6px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{text-align:left;padding:8px;border-bottom:1px solid #d8dee8}.muted{color:#596579}@media print{body{padding:0}@page{margin:16mm}}</style></head><body><h1>VATTAMS International Abacus Competition</h1><h2>"+esc(L.title)+"</h2><p><b>"+esc(student.student_name)+"</b><br><span class='muted'>Registration: "+esc(student.public_registration_id)+"</span><br>"+esc(L.range)+"</p><div class='grid'><div class='metric'>"+esc(L.practices)+"<b>"+report.count+"</b></div><div class='metric'>"+esc(L.activeDays)+"<b>"+report.activeDays+"/30</b></div><div class='metric'>"+esc(L.streak)+"<b>"+getPracticeStreak(student.recent).streak+"</b></div><div class='metric'>"+esc(L.average)+"<b>"+(report.average===null?"—":report.average+"%")+"</b></div><div class='metric'>"+esc(L.best)+"<b>"+(report.best===null?"—":report.best+"%")+"</b></div></div><h2>"+esc(L.history)+"</h2><table><thead><tr><th>Date</th><th>Score</th><th>Accuracy</th></tr></thead><tbody>"+(rows||"<tr><td colspan='3'>"+esc(L.empty)+"</td></tr>")+"</tbody></table><p class='muted'>Learning progress only; not an official competition result or certificate.</p><script>window.onload=()=>setTimeout(()=>window.print(),250);</script></body></html>";
 const w=window.open("","_blank");if(!w){window.alert("Please allow pop-ups to create the PDF report.");return;}w.document.open();w.document.write(html);w.document.close();
}

function downloadGuardianPracticeCsv(student:{student_name:string;public_registration_id:string;recent:Array<{date:string;score:number;total:number;percent:number}>},language:Language) {
  const labels:Record<Language,{date:string;score:string;accuracy:string;name:string;registration:string}> = {
    en:{date:"Practice date",score:"Score",accuracy:"Accuracy",name:"Student",registration:"Registration ID"},
    ta:{date:"பயிற்சி தேதி",score:"மதிப்பெண்",accuracy:"துல்லியம்",name:"மாணவர்",registration:"பதிவு எண்"},
    hi:{date:"अभ्यास की तारीख",score:"स्कोर",accuracy:"सटीकता",name:"विद्यार्थी",registration:"पंजीकरण आईडी"},
    te:{date:"అభ్యాస తేదీ",score:"స్కోరు",accuracy:"ఖచ్చితత్వం",name:"విద్యార్థి",registration:"రిజిస్ట్రేషన్ ఐడి"},
    kn:{date:"ಅಭ್ಯಾಸದ ದಿನಾಂಕ",score:"ಅಂಕ",accuracy:"ನಿಖರತೆ",name:"ವಿದ್ಯಾರ್ಥಿ",registration:"ನೋಂದಣಿ ಐಡಿ"},
    ml:{date:"പരിശീലന തീയതി",score:"സ്കോർ",accuracy:"കൃത്യത",name:"വിദ്യാർത്ഥി",registration:"രജിസ്ട്രേഷൻ ഐഡി"}
  };
  const L=labels[language],cell=(value:unknown)=>'"'+String(value??"").replace(/"/g,'""')+'"';
  const rows=[[L.name,student.student_name],[L.registration,student.public_registration_id],[],[L.date,L.score,L.accuracy],...student.recent.map(item=>[item.date,String(item.score)+"/"+String(item.total),String(item.percent)+"%"])];
  const csv="\\uFEFF"+rows.map(row=>row.map(cell).join(",")).join("\\r\\n");
  const blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),link=document.createElement("a");
  link.href=url;link.download="vattams-guardian-practice-"+student.public_registration_id+".csv";document.body.appendChild(link);link.click();link.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function downloadGuardianWeeklyPdf(student: {student_name:string;public_registration_id:string;recent:Array<{date:string;score:number;total:number;percent:number}>}, language: Language) {
 const report=getWeeklyPracticeSummary(student.recent);
 const labels=weeklyReportLabels[language];
 const escapeHtml=(value:unknown)=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char] as string));
 const rows=student.recent.slice(0,14).map(item=>"<tr><td>"+escapeHtml(item.date)+"</td><td>"+escapeHtml(item.score)+" / "+escapeHtml(item.total)+"</td><td>"+escapeHtml(item.percent)+"%</td></tr>").join("");
 const title=escapeHtml(labels.title);
 const html="<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>"+title+"</title><style>body{font-family:Arial,'Noto Sans Tamil',sans-serif;color:#172033;padding:28px;max-width:760px;margin:auto}h1{font-size:22px}h2{font-size:17px;margin-top:24px}.muted{color:#596579}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.metric{border:1px solid #d8dee8;border-radius:10px;padding:12px}.metric b{display:block;font-size:22px;margin-top:6px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{text-align:left;padding:9px;border-bottom:1px solid #d8dee8}@media print{body{padding:0}@page{margin:16mm}}</style></head><body><h1>VATTAMS International Abacus Competition</h1><h2>"+title+"</h2><p><b>"+escapeHtml(student.student_name)+"</b><br><span class='muted'>Registration: "+escapeHtml(student.public_registration_id)+"</span></p><div class='grid'><div class='metric'>"+escapeHtml(labels.thisWeek)+"<b>"+report.currentCount+"</b><span>"+escapeHtml(labels.average)+": "+(report.currentAverage===null?"—":report.currentAverage+"%")+"</span></div><div class='metric'>"+escapeHtml(labels.lastWeek)+"<b>"+report.previousCount+"</b><span>"+escapeHtml(labels.average)+": "+(report.previousAverage===null?"—":report.previousAverage+"%")+"</span></div><div class='metric'>"+escapeHtml(labels.change)+"<b>"+(report.change===null?"—":(report.change>0?"+":"")+report.change+"%")+"</b></div></div><h2>Recent practice history</h2><table><thead><tr><th>Date</th><th>Score</th><th>Accuracy</th></tr></thead><tbody>"+(rows||"<tr><td colspan='3'>No submitted practice records.</td></tr>")+"</tbody></table><p class='muted'>Generated from submitted daily practice records. This is a learning progress report, not an official competition result or certificate.</p><script>window.onload=()=>setTimeout(()=>window.print(),250);</script></body></html>";
 const reportWindow=window.open("","_blank");
 if(!reportWindow){window.alert("Please allow pop-ups to create the PDF report.");return;}
 reportWindow.document.open();reportWindow.document.write(html);reportWindow.document.close();
}

function getWeeklyPracticeSummary(records: Array<{date:string;percent:number}>) {
 const today = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const end = new Date(today+"T00:00:00Z").getTime();
 const recent = records.filter(item=>{const d=Date.parse(item.date+"T00:00:00Z");return d>=end-6*86400000&&d<=end;});
 const previous = records.filter(item=>{const d=Date.parse(item.date+"T00:00:00Z");return d>=end-13*86400000&&d<=end-7*86400000;});
 const avg=(items:typeof records)=>items.length?Math.round(items.reduce((sum,item)=>sum+Number(item.percent||0),0)/items.length):null;
 const currentAverage=avg(recent), previousAverage=avg(previous);
 return {currentCount:recent.length,previousCount:previous.length,currentAverage,previousAverage,change:currentAverage!==null&&previousAverage!==null?currentAverage-previousAverage:null};
}

function getFourWeekPracticeTrend(records:Array<{date:string;percent:number}>) {
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const end=Date.parse(today+"T00:00:00Z");
 return Array.from({length:4},(_,index)=>{
  const upper=end-index*7*86400000,lower=upper-6*86400000;
  const items=records.filter(item=>{const d=Date.parse(item.date+"T00:00:00Z");return d>=lower&&d<=upper;});
  return {count:items.length,average:items.length?Math.round(items.reduce((sum,item)=>sum+Number(item.percent||0),0)/items.length):null};
 }).reverse();
}
const accuracyGoalLabels:Record<Language,{title:string;target:string;achieved:string;remaining:string;empty:string;note:string}>={
 en:{title:"Weekly accuracy goal",target:"Target: 90% average accuracy",achieved:"Weekly target achieved!",remaining:"percentage points to reach this week's target",empty:"Complete a practice to start tracking your goal.",note:"A learning target only; it does not affect competition eligibility."},
 ta:{title:"வாராந்திர துல்லிய இலக்கு",target:"இலக்கு: 90% சராசரி துல்லியம்",achieved:"இந்த வார இலக்கை அடைந்துவிட்டீர்கள்!",remaining:"சதவீத புள்ளிகள் இலக்கை அடைய வேண்டும்",empty:"இலக்கைக் கண்காணிக்க ஒரு பயிற்சியை முடிக்கவும்.",note:"இது கற்றல் இலக்கு மட்டுமே; போட்டித் தகுதியை மாற்றாது."},
 hi:{title:"साप्ताहिक सटीकता लक्ष्य",target:"लक्ष्य: 90% औसत सटीकता",achieved:"इस सप्ताह का लक्ष्य पूरा हुआ!",remaining:"प्रतिशत अंक लक्ष्य तक पहुँचने के लिए बाकी",empty:"लक्ष्य ट्रैक करने के लिए एक अभ्यास पूरा करें।",note:"यह केवल सीखने का लक्ष्य है; प्रतियोगिता पात्रता पर असर नहीं।"},
 te:{title:"వారపు ఖచ్చితత్వ లక్ష్యం",target:"లక్ష్యం: 90% సగటు ఖచ్చితత్వం",achieved:"ఈ వారం లక్ష్యం చేరుకున్నారు!",remaining:"శాతం పాయింట్లు లక్ష్యానికి మిగిలి ఉన్నాయి",empty:"లక్ష్యాన్ని ట్రాక్ చేయడానికి ఒక అభ్యాసాన్ని పూర్తి చేయండి.",note:"ఇది అభ్యాస లక్ష్యం మాత్రమే; పోటీ అర్హతను మార్చదు."},
 kn:{title:"ವಾರದ ನಿಖರತೆ ಗುರಿ",target:"ಗುರಿ: 90% ಸರಾಸರಿ ನಿಖರತೆ",achieved:"ಈ ವಾರದ ಗುರಿ ತಲುಪಲಾಗಿದೆ!",remaining:"ಶೇಕಡಾವಾರು ಅಂಕಗಳು ಗುರಿಗೆ ಬಾಕಿ",empty:"ಗುರಿ ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ಒಂದು ಅಭ್ಯಾಸ ಪೂರ್ಣಗೊಳಿಸಿ.",note:"ಇದು ಕಲಿಕೆಯ ಗುರಿ ಮಾತ್ರ; ಸ್ಪರ್ಧೆಯ ಅರ್ಹತೆಯನ್ನು ಬದಲಾಯಿಸುವುದಿಲ್ಲ."},
 ml:{title:"ആഴ്ചയിലെ കൃത്യതാ ലക്ഷ്യം",target:"ലക്ഷ്യം: 90% ശരാശരി കൃത്യത",achieved:"ഈ ആഴ്ചയിലെ ലക്ഷ്യം നേടി!",remaining:"ശതമാന പോയിന്റുകൾ ലക്ഷ്യത്തിലെത്താൻ ബാക്കി",empty:"ലക്ഷ്യം ട്രാക്ക് ചെയ്യാൻ ഒരു പരിശീലനം പൂർത്തിയാക്കുക.",note:"ഇത് പഠനലക്ഷ്യം മാത്രം; മത്സര യോഗ്യതയെ ബാധിക്കില്ല."}
};
function WeeklyAccuracyGoal({records,language}:{records:Array<{date:string;percent:number}>;language:Language}) {
 const summary=getWeeklyPracticeSummary(records),labels=accuracyGoalLabels[language],average=summary.currentAverage;
 const value=average??0,remaining=Math.max(0,90-value);
 return <section className="practice-calendar weekly-accuracy-goal"><div className="weekly-goal-head"><div><h4>{labels.title}</h4><small>{labels.target}</small></div><strong>{average===null?"—":average+"%"}</strong></div><div className="learning-progress-track"><i style={{width:Math.max(0,Math.min(100,value/90*100))+"%"}}/></div><p>{average===null?labels.empty:remaining===0?labels.achieved:remaining+" "+labels.remaining}</p><small>{labels.note}</small></section>;
}
const fourWeekTrendLabels:Record<Language,{title:string;periods:string[];empty:string;average:string;practices:string}>={
 en:{title:"4-week accuracy trend",periods:["4 weeks ago","3 weeks ago","2 weeks ago","This week"],empty:"No completed practice in this period.",average:"Average accuracy",practices:"practices"},
 ta:{title:"4 வார துல்லிய முன்னேற்றம்",periods:["4 வாரங்களுக்கு முன்","3 வாரங்களுக்கு முன்","2 வாரங்களுக்கு முன்","இந்த வாரம்"],empty:"இந்த காலத்தில் பயிற்சி இல்லை.",average:"சராசரி துல்லியம்",practices:"பயிற்சிகள்"},
 hi:{title:"4-सप्ताह सटीकता रुझान",periods:["4 सप्ताह पहले","3 सप्ताह पहले","2 सप्ताह पहले","इस सप्ताह"],empty:"इस अवधि में कोई अभ्यास पूरा नहीं हुआ।",average:"औसत सटीकता",practices:"अभ्यास"},
 te:{title:"4 వారాల ఖచ్చితత్వ ధోరణి",periods:["4 వారాల క్రితం","3 వారాల క్రితం","2 వారాల క్రితం","ఈ వారం"],empty:"ఈ సమయంలో అభ్యాసం పూర్తి కాలేదు.",average:"సగటు ఖచ్చితత్వం",practices:"అభ్యాసాలు"},
 kn:{title:"4 ವಾರಗಳ ನಿಖರತೆ ಪ್ರವೃತ್ತಿ",periods:["4 ವಾರಗಳ ಹಿಂದೆ","3 ವಾರಗಳ ಹಿಂದೆ","2 ವಾರಗಳ ಹಿಂದೆ","ಈ ವಾರ"],empty:"ಈ ಅವಧಿಯಲ್ಲಿ ಅಭ್ಯಾಸ ಪೂರ್ಣಗೊಂಡಿಲ್ಲ.",average:"ಸರಾಸರಿ ನಿಖರತೆ",practices:"ಅಭ್ಯಾಸಗಳು"},
 ml:{title:"4 ആഴ്ച കൃത്യതാ പ്രവണത",periods:["4 ആഴ്ച മുമ്പ്","3 ആഴ്ച മുമ്പ്","2 ആഴ്ച മുമ്പ്","ഈ ആഴ്ച"],empty:"ഈ കാലയളവിൽ പരിശീലനം പൂർത്തിയാക്കിയിട്ടില്ല.",average:"ശരാശരി കൃത്യത",practices:"പരിശീലനങ്ങൾ"}
};
function getPracticePerformanceInsight(records: Array<{percent:number}>, language: Language): string {
  const labels = performanceInsightLabels[language];
  if (records.length < 3) return labels.insufficient;
  const latest = records.slice(0, Math.min(5, records.length));
  const previous = records.slice(latest.length, Math.min(latest.length * 2, records.length));
  const average = (items: typeof records) => items.reduce((sum, item) => sum + Number(item.percent || 0), 0) / items.length;
  const current = average(latest);
  if (current >= 90) return labels.strong;
  if (!previous.length) return current >= 70 ? labels.steady : labels.focus;
  const change = current - average(previous);
  return change >= 5 ? labels.improving : change <= -5 ? labels.focus : labels.steady;
}

function downloadStudentWeeklyPdf(progress:PracticeProgress,language:Language) {
 const report=getWeeklyPracticeSummary(progress.recent),L=weeklyReportLabels[language];
 const esc=(value:unknown)=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char] as string));
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const end=Date.parse(today+"T00:00:00Z");
 const items=progress.recent.filter(item=>{const d=Date.parse(item.date+"T00:00:00Z");return d>=end-13*86400000&&d<=end;});
 const rows=items.map(item=>"<tr><td>"+esc(item.date)+"</td><td>"+esc(item.score)+" / "+esc(item.total)+"</td><td>"+esc(item.percent)+"%</td></tr>").join("");
 const change=report.change===null?"—":(report.change>0?"+":"")+report.change+"%";
 const insight=report.change===null?L.notEnough:report.change>=5?L.improved:report.change<=-5?L.declined:L.steady;
 const html="<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>"+esc(L.title)+"</title><style>body{font-family:Arial,'Noto Sans Tamil',sans-serif;color:#172033;padding:28px;max-width:760px;margin:auto}h1{font-size:22px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.metric{border:1px solid #d8dee8;border-radius:10px;padding:12px}.metric b{display:block;font-size:22px;margin-top:6px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{text-align:left;padding:8px;border-bottom:1px solid #d8dee8}.muted{color:#596579}@media print{body{padding:0}@page{margin:16mm}}</style></head><body><h1>VATTAMS International Abacus Competition</h1><h2>"+esc(L.title)+"</h2><div class='grid'><div class='metric'>"+esc(L.thisWeek)+"<b>"+report.currentCount+"</b><span>"+esc(L.average)+": "+(report.currentAverage===null?"—":report.currentAverage+"%")+"</span></div><div class='metric'>"+esc(L.lastWeek)+"<b>"+report.previousCount+"</b><span>"+esc(L.average)+": "+(report.previousAverage===null?"—":report.previousAverage+"%")+"</span></div><div class='metric'>"+esc(L.change)+"<b>"+esc(change)+"</b></div></div><p><b>"+esc(insight)+"</b></p><h2>Practice history · 14 days</h2><table><thead><tr><th>Date</th><th>Score</th><th>Accuracy</th></tr></thead><tbody>"+(rows||"<tr><td colspan='3'>"+esc("No submitted practice in this period.")+"</td></tr>")+"</tbody></table><p class='muted'>Learning progress only; not an official competition result or certificate.</p><script>window.onload=()=>setTimeout(()=>window.print(),250);</script></body></html>";
 const w=window.open("","_blank");if(!w){window.alert("Please allow pop-ups to create the PDF report.");return;}w.document.open();w.document.write(html);w.document.close();
}

function downloadStudentMonthlyPdf(progress:PracticeProgress,language:Language) {
 const report=getMonthlyPracticeSummary(progress.recent),L=monthlyReportLabels[language];
 const esc=(value:unknown)=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char] as string));
 const rows=report.items.map(item=>"<tr><td>"+esc(item.date)+"</td><td>"+esc(item.score)+" / "+esc(item.total)+"</td><td>"+esc(item.percent)+"%</td></tr>").join("");
 const html="<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>"+esc(L.title)+"</title><style>body{font-family:Arial,'Noto Sans Tamil',sans-serif;color:#172033;padding:28px;max-width:760px;margin:auto}h1{font-size:22px}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.metric{border:1px solid #d8dee8;border-radius:10px;padding:12px}.metric b{display:block;font-size:22px;margin-top:6px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{text-align:left;padding:8px;border-bottom:1px solid #d8dee8}.muted{color:#596579}@media print{body{padding:0}@page{margin:16mm}}</style></head><body><h1>VATTAMS International Abacus Competition</h1><h2>"+esc(L.title)+"</h2><p>"+esc(L.range)+"</p><div class='grid'><div class='metric'>"+esc(L.practices)+"<b>"+report.count+"</b></div><div class='metric'>"+esc(L.activeDays)+"<b>"+report.activeDays+"/30</b></div><div class='metric'>"+esc(L.average)+"<b>"+(report.average===null?"—":report.average+"%")+"</b></div><div class='metric'>"+esc(L.best)+"<b>"+(report.best===null?"—":report.best+"%")+"</b></div></div><h2>"+esc(L.history)+"</h2><table><thead><tr><th>Date</th><th>Score</th><th>Accuracy</th></tr></thead><tbody>"+(rows||"<tr><td colspan='3'>"+esc(L.empty)+"</td></tr>")+"</tbody></table><p class='muted'>Learning progress only; not an official competition result or certificate.</p><script>window.onload=()=>setTimeout(()=>window.print(),250);</script></body></html>";
 const w=window.open("","_blank");if(!w){window.alert("Please allow pop-ups to create the PDF report.");return;}w.document.open();w.document.write(html);w.document.close();
}

const achievementCertificateLabels:Record<Language,{title:string;subtitle:string;earned:string;practices:string;days:string;best:string;disclaimer:string;print:string}>={
 en:{title:"Learning Achievement Certificate",subtitle:"This certificate recognises progress in daily abacus practice.",earned:"Milestones achieved",practices:"Completed practices",days:"Practice days",best:"Best score",disclaimer:"Practice achievement only. This is not an official competition certificate, rank, qualification or award.",print:"Print / Save as PDF"},
 ta:{title:"கற்றல் சாதனைச் சான்றிதழ்",subtitle:"தினசரி அபாகஸ் பயிற்சியில் அடைந்த முன்னேற்றத்திற்கான பாராட்டு.",earned:"பெற்ற சாதனைகள்",practices:"முடித்த பயிற்சிகள்",days:"பயிற்சி நாட்கள்",best:"சிறந்த மதிப்பெண்",disclaimer:"இது பயிற்சி சாதனைக்கானது மட்டுமே. அதிகாரப்பூர்வ போட்டிச் சான்றிதழ் அல்லது தரவரிசை அல்ல.",print:"அச்சிடு / PDF சேமி"},
 hi:{title:"अभ्यास उपलब्धि प्रमाणपत्र",subtitle:"दैनिक अबेकस अभ्यास में प्रगति की पहचान।",earned:"प्राप्त उपलब्धियाँ",practices:"पूर्ण अभ्यास",days:"अभ्यास के दिन",best:"सर्वश्रेष्ठ अंक",disclaimer:"यह केवल अभ्यास उपलब्धि है, आधिकारिक प्रतियोगिता प्रमाणपत्र या रैंक नहीं।",print:"प्रिंट / PDF सहेजें"},
 te:{title:"అభ్యాస సాధన సర్టిఫికేట్",subtitle:"రోజువారీ అబాకస్ అభ్యాసంలో సాధించిన పురోగతికి గుర్తింపు.",earned:"సాధించిన మైలురాళ్లు",practices:"పూర్తి చేసిన అభ్యాసాలు",days:"అభ్యాస రోజులు",best:"ఉత్తమ స్కోరు",disclaimer:"ఇది అభ్యాస సాధన మాత్రమే; అధికారిక పోటీ సర్టిఫికేట్ లేదా ర్యాంక్ కాదు.",print:"ప్రింట్ / PDF సేవ్"},
 kn:{title:"ಅಭ್ಯಾಸ ಸಾಧನೆ ಪ್ರಮಾಣಪತ್ರ",subtitle:"ದೈನಂದಿನ ಅಬಾಕಸ್ ಅಭ್ಯಾಸದ ಪ್ರಗತಿಗೆ ಗುರುತింపు.",earned:"ಸಾಧಿಸಿದ ಮೈಲಿಗಲ್ಲುಗಳು",practices:"ಪೂರ್ಣಗೊಳಿಸಿದ ಅಭ್ಯಾಸಗಳು",days:"ಅಭ್ಯಾಸದ ದಿನಗಳು",best:"ಅತ್ಯುತ್ತಮ ಅಂಕ",disclaimer:"ಇದು ಅಭ್ಯಾಸ ಸಾಧನೆ ಮಾತ್ರ; ಅಧಿಕೃತ ಸ್ಪರ್ಧಾ ಪ್ರಮಾಣಪತ್ರ ಅಥವಾ ಶ್ರೇಣಿ ಅಲ್ಲ.",print:"ಮುದ್ರಿಸಿ / PDF ಉಳಿಸಿ"},
 ml:{title:"പഠന നേട്ട സർട്ടിഫിക്കറ്റ്",subtitle:"ദൈനംദിന അബാക്കസ് പരിശീലനത്തിലെ പുരോഗതിക്കുള്ള അംഗീകാരം.",earned:"നേടിയ നേട്ടങ്ങൾ",practices:"പൂർത്തിയാക്കിയ പരിശീലനങ്ങൾ",days:"പരിശീലന ദിവസങ്ങൾ",best:"മികച്ച സ്കോർ",disclaimer:"ഇത് പരിശീലന നേട്ടം മാത്രമാണ്; ഔദ്യോഗിക മത്സര സർട്ടിഫിക്കറ്റോ റാങ്കോ അല്ല.",print:"പ്രിന്റ് / PDF സംരക്ഷിക്കുക"}
};
function downloadStudentAchievementCertificate(progress:PracticeProgress,earned:string[],language:Language){
 const L=achievementCertificateLabels[language],esc=(value:unknown)=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char] as string));
 const html="<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>"+esc(L.title)+"</title><style>*{box-sizing:border-box}body{font-family:Arial,'Noto Sans Tamil',sans-serif;color:#182235;margin:0;padding:24px}.certificate{max-width:900px;min-height:620px;margin:auto;border:10px double #b58a3b;padding:48px;text-align:center;display:flex;flex-direction:column;justify-content:center}.brand{letter-spacing:3px;font-weight:700;color:#8b6829}.rule{height:1px;background:#b58a3b;margin:22px 0}.subtitle{color:#526078}.badges{display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin:22px 0}.badges span{border:1px solid #b58a3b;border-radius:30px;padding:9px 15px}.stats{display:flex;justify-content:center;gap:32px;flex-wrap:wrap;margin:12px}.stats b{display:block;font-size:22px;margin-top:5px}.note{font-size:12px;color:#596579;margin-top:28px}button{margin:18px auto;display:block;padding:12px 20px}@media print{button{display:none}.certificate{min-height:90vh}@page{size:landscape;margin:12mm}}</style></head><body><main class='certificate'><div class='brand'>VATTAMS · INTERNATIONAL ABACUS</div><div class='rule'></div><h1>"+esc(L.title)+"</h1><p class='subtitle'>"+esc(L.subtitle)+"</p><h2>"+esc(L.earned)+"</h2><div class='badges'>"+earned.map(x=>"<span>"+esc(x)+"</span>").join("")+"</div><div class='stats'><div>"+esc(L.practices)+"<b>"+progress.completed_practices+"</b></div><div>"+esc(L.days)+"<b>"+progress.practice_days+"</b></div><div>"+esc(L.best)+"<b>"+progress.best_score+"/"+progress.best_total+"</b></div></div><div class='rule'></div><p class='note'>"+esc(L.disclaimer)+"</p></main><button onclick='window.print()'>"+esc(L.print)+"</button></body></html>";
 const w=window.open("","_blank");if(!w){window.alert("Please allow pop-ups to create the certificate.");return;}w.document.open();w.document.write(html);w.document.close();
}

function downloadGuardianAchievementCertificate(student:GuardianPracticeSummary,language:Language){
 const L=achievementCertificateLabels[language],esc=(value:unknown)=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char] as string));
 const earned:string[]=[];
 if(student.completed_practices>=1)earned.push(learningLabels[language].first);
 if(student.practice_days>=5)earned.push(learningLabels[language].consistency);
 if(student.completed_practices>=10)earned.push(learningLabels[language].dedicated);
 if(student.recent.some(x=>x.percent===100))earned.push(learningLabels[language].perfect);
 if(!earned.length)return;
 const html="<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>"+esc(L.title)+"</title><style>*{box-sizing:border-box}body{font-family:Arial,'Noto Sans Tamil',sans-serif;color:#182235;margin:0;padding:24px}.certificate{max-width:900px;min-height:620px;margin:auto;border:10px double #b58a3b;padding:48px;text-align:center;display:flex;flex-direction:column;justify-content:center}.brand{letter-spacing:3px;font-weight:700;color:#8b6829}.rule{height:1px;background:#b58a3b;margin:22px 0}.badges{display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin:22px 0}.badges span{border:1px solid #b58a3b;border-radius:30px;padding:9px 15px}.stats{display:flex;justify-content:center;gap:32px;flex-wrap:wrap;margin:12px}.stats b{display:block;font-size:22px;margin-top:5px}.note{font-size:12px;color:#596579;margin-top:28px}button{margin:18px auto;display:block;padding:12px 20px}@media print{button{display:none}.certificate{min-height:90vh}@page{size:landscape;margin:12mm}}</style></head><body><main class='certificate'><div class='brand'>VATTAMS · INTERNATIONAL ABACUS</div><div class='rule'></div><h1>"+esc(L.title)+"</h1><p>"+esc(L.subtitle)+"</p><h2>"+esc(student.student_name)+"</h2><p>"+esc(student.public_registration_id)+"</p><h3>"+esc(L.earned)+"</h3><div class='badges'>"+earned.map(x=>"<span>"+esc(x)+"</span>").join("")+"</div><div class='stats'><div>"+esc(L.practices)+"<b>"+student.completed_practices+"</b></div><div>"+esc(L.days)+"<b>"+student.practice_days+"</b></div><div>"+esc(L.best)+"<b>"+student.best_score+"/"+student.best_total+"</b></div></div><div class='rule'></div><p class='note'>"+esc(L.disclaimer)+"</p></main><button onclick='window.print()'>"+esc(L.print)+"</button></body></html>";
 const w=window.open("","_blank");if(!w){window.alert("Please allow pop-ups to create the certificate.");return;}w.document.open();w.document.write(html);w.document.close();
}
function downloadStudentPracticeCsv(progress:PracticeProgress,language:Language) {
  const labels:Record<Language,{date:string;score:string;accuracy:string;filename:string}> = {
    en:{date:"Practice date",score:"Score",accuracy:"Accuracy",filename:"vattams-practice-history"},
    ta:{date:"பயிற்சி தேதி",score:"மதிப்பெண்",accuracy:"துல்லியம்",filename:"vattams-practice-history"},
    hi:{date:"अभ्यास की तारीख",score:"स्कोर",accuracy:"सटीकता",filename:"vattams-practice-history"},
    te:{date:"అభ్యాస తేదీ",score:"స్కోరు",accuracy:"ఖచ్చితత్వం",filename:"vattams-practice-history"},
    kn:{date:"ಅಭ್ಯಾಸದ ದಿನಾಂಕ",score:"ಅಂಕ",accuracy:"ನಿಖರತೆ",filename:"vattams-practice-history"},
    ml:{date:"പരിശീലന തീയതി",score:"സ്കോർ",accuracy:"കൃത്യത",filename:"vattams-practice-history"}
  };
  const L=labels[language];
  const cell=(value:unknown)=>'"'+String(value??"").replace(/"/g,'""')+'"';
  const csv="\uFEFF"+[[L.date,L.score,L.accuracy],...progress.recent.map(item=>[item.date,String(item.score)+"/"+String(item.total),String(item.percent)+"%"])].map(row=>row.map(cell).join(",")).join("\r\n");
  const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob);
  const link=document.createElement("a");
  link.href=url;link.download=L.filename+".csv";document.body.appendChild(link);link.click();link.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function FilterablePracticeHistory({records,language,heading,mode="student",registrationId}:{records:Array<{date:string;score:number;total:number;percent:number}>;language:Language;heading:string;mode?:"student"|"guardian";registrationId?:string}) {
 const [fullHistory,setFullHistory]=useState<Array<{date:string;score:number;total:number;percent:number}>|null>(null);
 const [loadingFullHistory,setLoadingFullHistory]=useState(false);
 const [historyError,setHistoryError]=useState("");
 const sourceRecords=fullHistory??records;
 const loadFullHistory=async()=>{if(!supabase||loadingFullHistory)return;setLoadingFullHistory(true);setHistoryError("");const collected:Array<{date:string;score:number;total:number;percent:number}>=[];let page=1,total=0;try{do{const body=mode==="guardian"?{action:"get_guardian_practice_history",registration_id:registrationId,page,page_size:500}:{action:"get_practice_history",page,page_size:500};const {data,error}=await supabase.functions.invoke("abacus-exam-engine",{body});if(error||data?.error)throw new Error(data?.error??error?.message??"History unavailable");const result=data?.result;if(!result||!Array.isArray(result.records)||!Number.isSafeInteger(result.total_count))throw new Error("History response was invalid");collected.push(...result.records);total=result.total_count;page+=1;if(result.records.length===0&&collected.length<total)throw new Error("History page was incomplete; please retry");}while(collected.length<total);setFullHistory(collected);}catch(err){setHistoryError(err instanceof Error?err.message:"History unavailable");}finally{setLoadingFullHistory(false);}};
 const [range,setRange]=useState<"7"|"30"|"all">("30");
 const [historyOrder,setHistoryOrder]=useState<"newest"|"oldest">("newest");
 const [accuracyFilter,setAccuracyFilter]=useState<"all"|"90"|"70"|"50"|"below50">("all");
 const [dateSearch,setDateSearch]=useState("");
 const [historyPage,setHistoryPage]=useState(1);
 const [pageSize,setPageSize]=useState<10|20|50>(20);
 const labels={
 en:{week:"7 days",month:"30 days",all:"Latest 30",historyLimit:"Showing the latest 30 submitted practices.",empty:"No practice in this period.",export:"Export this range",count:"Practices",average:"Average",best:"Best",change:"Progress change",bands:"Accuracy distribution",excellent:"90–100%",good:"70–89%",developing:"50–69%",support:"Below 50%",days:"Practice days",weekdays:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],bestDate:"Best result date",weekdayAccuracy:"Average accuracy",consistency:"Practice consistency",lastPractice:"Days since last practice",bestWeekday:"Strongest practice weekday",longestStreak:"Longest practice streak",trend:"Accuracy trend",focusWeekday:"Needs more practice",periodCompare:"Vs previous period",practiceDaysChange:"Practice days vs previous period",sessionsPerDay:"Practices per active day",newestFirst:"Newest first",oldestFirst:"Oldest first",previousPage:"Previous",nextPage:"Next",page:"Page",of:"of",pageSize:"Rows per page",loadFull:"Load full history",fullLoaded:"Full history loaded",loadingFull:"Loading history…",trendUp:"Improving",trendDown:"Needs attention",trendStable:"Steady",trendNoData:"Not enough comparison data",trendInsight:"Trend insight",currentPeriod:"Current period",previousPeriod:"Previous period",accuracyFilter:"Accuracy",allAccuracy:"All",above90:"90%+",above70:"70–89%",above50:"50–69%",below50:"Below 50%",noMatches:"No practices match this accuracy filter.",matches:"Matching practices",searchDate:"Find exact date",resetFilters:"Reset filters",csvRange:"Date range",csvFilter:"Accuracy filter",csvGenerated:"Exported at",jsonExport:"Export JSON",csvDate:"Practice date",csvWeekday:"Weekday",csvScore:"Score",csvAccuracy:"Accuracy"},
 ta:{week:"7 நாட்கள்",month:"30 நாட்கள்",all:"சமீபத்திய 30",historyLimit:"சமீபத்திய 30 முடித்த பயிற்சிகள் மட்டும் காட்டப்படுகின்றன.",empty:"இந்த காலத்தில் பயிற்சி இல்லை.",export:"இந்த பதிவுகளை CSV ஆகப் பதிவிறக்கு",count:"பயிற்சிகள்",average:"சராசரி",best:"சிறந்த மதிப்பெண்",change:"முன்னேற்ற மாற்றம்",bands:"துல்லிய மதிப்பெண் பகிர்வு",excellent:"90–100%",good:"70–89%",developing:"50–69%",support:"50%-க்கு கீழ்",days:"பயிற்சி நாட்கள்",weekdays:["ஞாயிறு","திங்கள்","செவ்வாய்","புதன்","வியாழன்","வெள்ளி","சனி"],bestDate:"சிறந்த மதிப்பெண் பெற்ற நாள்",weekdayAccuracy:"சராசரி துல்லியம்",consistency:"பயிற்சி தொடர்ச்சி",lastPractice:"கடைசி பயிற்சிக்குப் பின் நாட்கள்",bestWeekday:"சிறந்த பயிற்சி நாள்",longestStreak:"தொடர்ச்சியான பயிற்சி நாட்கள்",trend:"துல்லிய மதிப்பெண் போக்கு",focusWeekday:"மேலும் பயிற்சி தேவைப்படும் நாள்",periodCompare:"முந்தைய காலத்துடன் ஒப்பீடு",practiceDaysChange:"முந்தைய காலத்துடன் பயிற்சி நாட்கள் ஒப்பீடு",sessionsPerDay:"ஒரு பயிற்சி நாளுக்கான பயிற்சிகள்",newestFirst:"புதியவை முதலில்",oldestFirst:"பழையவை முதலில்",previousPage:"முந்தையது",nextPage:"அடுத்தது",page:"பக்கம்",of:"இல்",pageSize:"ஒரு பக்கத்தில்",loadFull:"முழு வரலாற்றைப் பார்க்க",fullLoaded:"முழு வரலாறும் ஏற்றப்பட்டது",loadingFull:"வரலாறு ஏற்றப்படுகிறது…",trendUp:"முன்னேற்றம்",trendDown:"கவனம் தேவை",trendStable:"நிலையான முன்னேற்றம்",trendNoData:"ஒப்பிட போதிய தரவு இல்லை",trendInsight:"போக்கு விளக்கம்",currentPeriod:"தற்போதைய காலம்",previousPeriod:"முந்தைய காலம்",accuracyFilter:"துல்லியம்",allAccuracy:"அனைத்தும்",above90:"90%+",above70:"70–89%",above50:"50–69%",below50:"50%-க்கு கீழ்",noMatches:"இந்த துல்லிய வடிகட்டிக்கு பொருந்தும் பயிற்சிகள் இல்லை.",matches:"பொருந்தும் பயிற்சிகள்",searchDate:"குறிப்பிட்ட தேதியைத் தேடு",resetFilters:"வடிகட்டிகளை மீட்டமை",csvRange:"தேதி வரம்பு",csvFilter:"துல்லிய வடிகட்டி",csvGenerated:"ஏற்றுமதி நேரம்",jsonExport:"JSON ஆகப் பதிவிறக்கு",csvDate:"பயிற்சி தேதி",csvWeekday:"வார நாள்",csvScore:"மதிப்பெண்",csvAccuracy:"துல்லியம்"},
 hi:{week:"7 दिन",month:"30 दिन",all:"नवीनतम 30",historyLimit:"केवल नवीनतम 30 पूर्ण अभ्यास दिखाए जा रहे हैं।",empty:"इस अवधि में अभ्यास नहीं है।",export:"इस अवधि का CSV डाउनलोड करें",count:"अभ्यास",average:"औसत",best:"सर्वश्रेष्ठ",change:"प्रगति में बदलाव",bands:"सटीकता वितरण",excellent:"90–100%",good:"70–89%",developing:"50–69%",support:"50% से कम",days:"अभ्यास के दिन",weekdays:["रवि","सोम","मंगल","बुध","गुरु","शुक्र","शनि"],bestDate:"सर्वश्रेष्ठ स्कोर की तारीख",weekdayAccuracy:"औसत सटीकता",consistency:"अभ्यास निरंतरता",lastPractice:"अंतिम अभ्यास के बाद दिन",bestWeekday:"सबसे अच्छा अभ्यास दिन",longestStreak:"सबसे लंबी अभ्यास श्रृंखला",trend:"सटीकता का रुझान",focusWeekday:"अधिक अभ्यास की जरूरत वाला दिन",periodCompare:"पिछली अवधि से तुलना",practiceDaysChange:"पिछली अवधि से अभ्यास दिनों की तुलना",sessionsPerDay:"प्रति सक्रिय दिन अभ्यास",newestFirst:"नवीनतम पहले",oldestFirst:"सबसे पुराने पहले",previousPage:"पिछला",nextPage:"अगला",page:"पृष्ठ",of:"में से",pageSize:"प्रति पृष्ठ",loadFull:"पूरा इतिहास देखें",fullLoaded:"पूरा इतिहास लोड हुआ",loadingFull:"इतिहास लोड हो रहा है…",trendUp:"सुधार हो रहा है",trendDown:"ध्यान देने की जरूरत",trendStable:"स्थिर",trendNoData:"तुलना के लिए पर्याप्त डेटा नहीं",trendInsight:"रुझान का संकेत",currentPeriod:"वर्तमान अवधि",previousPeriod:"पिछली अवधि",accuracyFilter:"सटीकता",allAccuracy:"सभी",above90:"90%+",above70:"70–89%",above50:"50–69%",below50:"50% से कम",noMatches:"इस सटीकता फ़िल्टर से मेल खाने वाला अभ्यास नहीं है।",matches:"मेल खाते अभ्यास",searchDate:"तारीख खोजें",resetFilters:"फ़िल्टर रीसेट करें",csvRange:"तिथि सीमा",csvFilter:"सटीकता फ़िल्टर",csvGenerated:"निर्यात समय",jsonExport:"JSON डाउनलोड करें",csvDate:"अभ्यास की तारीख",csvWeekday:"सप्ताह का दिन",csvScore:"स्कोर",csvAccuracy:"सटीकता"},
 te:{week:"7 రోజులు",month:"30 రోజులు",all:"ఇటీవలి 30",historyLimit:"ఇటీవలి 30 పూర్తయిన అభ్యాసాలు మాత్రమే చూపబడుతున్నాయి.",empty:"ఈ వ్యవధిలో అభ్యాసం లేదు.",export:"ఈ వివరాలను CSVగా డౌన్‌లోడ్ చేయండి",count:"అభ్యాసాలు",average:"సగటు",best:"ఉత్తమం",change:"పురోగతి మార్పు",bands:"ఖచ్చితత్వ పంపిణీ",excellent:"90–100%",good:"70–89%",developing:"50–69%",support:"50% కంటే తక్కువ",days:"అభ్యాస రోజులు",weekdays:["ఆది","సోమ","మంగళ","బుధ","గురు","శుక్ర","శని"],bestDate:"ఉత్తమ స్కోరు తేదీ",weekdayAccuracy:"సగటు ఖచ్చితత్వం",consistency:"అభ్యాస నిరంతరత",lastPractice:"చివరి అభ్యాసం తర్వాత రోజులు",bestWeekday:"ఉత్తమ అభ్యాస దినం",longestStreak:"అత్యధిక వరుస అభ్యాస రోజులు",trend:"ఖచ్చితత్వ ధోరణి",focusWeekday:"మరింత అభ్యాసం అవసరమైన రోజు",periodCompare:"మునుపటి కాలంతో పోలిక",practiceDaysChange:"మునుపటి కాలంతో అభ్యాస రోజుల పోలిక",sessionsPerDay:"సక్రియ రోజుకు అభ్యాసాలు",newestFirst:"కొత్తవి ముందు",oldestFirst:"పాతవి ముందు",previousPage:"మునుపటి",nextPage:"తదుపరి",page:"పేజీ",of:"లో",pageSize:"ఒక్కో పేజీకి",loadFull:"పూర్తి చరిత్ర చూడండి",fullLoaded:"పూర్తి చరిత్ర లోడ్ అయింది",loadingFull:"చరిత్ర లోడ్ అవుతోంది…",trendUp:"మెరుగుదల",trendDown:"శ్రద్ధ అవసరం",trendStable:"స్థిరంగా ఉంది",trendNoData:"పోలికకు సరిపడా డేటా లేదు",trendInsight:"ధోరణి విశ్లేషణ",currentPeriod:"ప్రస్తుత కాలం",previousPeriod:"మునుపటి కాలం",accuracyFilter:"ఖచ్చితత్వం",allAccuracy:"అన్నీ",above90:"90%+",above70:"70–89%",above50:"50–69%",below50:"50% కంటే తక్కువ",noMatches:"ఈ ఖచ్చితత్వ ఫిల్టర్‌కు సరిపోయే అభ్యాసాలు లేవు.",matches:"సరిపోయే అభ్యాసాలు",searchDate:"తేదీని వెతకండి",resetFilters:"ఫిల్టర్‌లను రీసెట్ చేయండి",csvRange:"తేదీ పరిధి",csvFilter:"ఖచ్చితత్వ ఫిల్టర్",csvGenerated:"ఎగుమతి సమయం",jsonExport:"JSON డౌన్‌లోడ్",csvDate:"అభ్యాస తేదీ",csvWeekday:"వారంలో రోజు",csvScore:"స్కోరు",csvAccuracy:"ఖచ్చితత్వం"},
 kn:{week:"7 ದಿನಗಳು",month:"30 ದಿನಗಳು",all:"ಇತ್ತೀಚಿನ 30",historyLimit:"ಇತ್ತೀಚಿನ 30 ಪೂರ್ಣಗೊಂಡ ಅಭ್ಯಾಸಗಳನ್ನು ಮಾತ್ರ ತೋರಿಸಲಾಗುತ್ತಿದೆ.",empty:"ಈ ಅವಧಿಯಲ್ಲಿ ಅಭ್ಯಾಸವಿಲ್ಲ.",export:"ಈ ಅವಧಿಯ CSV ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ",count:"ಅಭ್ಯಾಸಗಳು",average:"ಸರಾಸರಿ",best:"ಅತ್ಯುತ್ತಮ",change:"ಪ್ರಗತಿ ಬದಲಾವಣೆ",bands:"ನಿಖರತೆ ಹಂಚಿಕೆ",excellent:"90–100%",good:"70–89%",developing:"50–69%",support:"50% ಕ್ಕಿಂತ ಕಡಿಮೆ",days:"ಅಭ್ಯಾಸದ ದಿನಗಳು",weekdays:["ಭಾನು","ಸೋಮ","ಮಂಗಳ","ಬುಧ","ಗುರು","ಶುಕ್ರ","ಶನಿ"],bestDate:"ಅತ್ಯುತ್ತಮ ಅಂಕದ ದಿನ",weekdayAccuracy:"ಸರಾಸರಿ ನಿಖರತೆ",consistency:"ಅಭ್ಯಾಸ ನಿರಂತರತೆ",lastPractice:"ಕೊನೆಯ ಅಭ್ಯಾಸದ ನಂತರದ ದಿನಗಳು",bestWeekday:"ಅತ್ಯುತ್ತಮ ಅಭ್ಯಾಸದ ದಿನ",longestStreak:"ಅತಿ ಉದ್ದದ ಅಭ್ಯಾಸ ಸರಣಿ",trend:"ನಿಖರತೆಯ ಪ್ರವೃತ್ತಿ",focusWeekday:"ಹೆಚ್ಚು ಅಭ್ಯಾಸ ಬೇಕಾದ ದಿನ",periodCompare:"ಹಿಂದಿನ ಅವಧಿಯೊಂದಿಗೆ ಹೋಲಿಕೆ",practiceDaysChange:"ಹಿಂದಿನ ಅವಧಿಯ ಅಭ್ಯಾಸ ದಿನಗಳ ಹೋಲಿಕೆ",sessionsPerDay:"ಸಕ್ರಿಯ ದಿನಕ್ಕೆ ಅಭ್ಯಾಸಗಳು",newestFirst:"ಹೊಸವು ಮೊದಲು",oldestFirst:"ಹಳೆಯವು ಮೊದಲು",previousPage:"ಹಿಂದಿನ",nextPage:"ಮುಂದಿನ",page:"ಪುಟ",of:"ರಲ್ಲಿ",pageSize:"ಪ್ರತಿ ಪುಟಕ್ಕೆ",loadFull:"ಪೂರ್ಣ ಇತಿಹಾಸ ವೀಕ್ಷಿಸಿ",fullLoaded:"ಪೂರ್ಣ ಇತಿಹಾಸ ಲೋಡ್ ಆಗಿದೆ",loadingFull:"ಇತಿಹಾಸ ಲೋಡ್ ಆಗುತ್ತಿದೆ…",trendUp:"ಸುಧಾರಣೆ",trendDown:"ಗಮನ ಅಗತ್ಯ",trendStable:"ಸ್ಥಿರವಾಗಿದೆ",trendNoData:"ಹೋಲಿಕೆಗೆ ಸಾಕಷ್ಟು ಮಾಹಿತಿ ಇಲ್ಲ",trendInsight:"ಪ್ರವೃತ್ತಿ ವಿವರಣೆ",currentPeriod:"ಪ್ರಸ್ತುತ ಅವಧಿ",previousPeriod:"ಹಿಂದಿನ ಅವಧಿ",accuracyFilter:"ನಿಖರತೆ",allAccuracy:"ಎಲ್ಲಾ",above90:"90%+",above70:"70–89%",above50:"50–69%",below50:"50% ಕ್ಕಿಂತ ಕಡಿಮೆ",noMatches:"ಈ ನಿಖರತೆ ಫಿಲ್ಟರ್‌ಗೆ ಹೊಂದುವ ಅಭ್ಯಾಸಗಳಿಲ್ಲ.",matches:"ಹೊಂದುವ ಅಭ್ಯಾಸಗಳು",searchDate:"ದಿನಾಂಕ ಹುಡುಕಿ",resetFilters:"ಫಿಲ್ಟರ್ ಮರುಹೊಂದಿಸಿ",csvRange:"ದಿನಾಂಕ ವ್ಯಾಪ್ತಿ",csvFilter:"ನಿಖರತೆ ಫಿಲ್ಟರ್",csvGenerated:"ರಫ್ತು ಸಮಯ",jsonExport:"JSON ಡೌನ್‌ಲೋಡ್",csvDate:"ಅಭ್ಯಾಸದ ದಿನಾಂಕ",csvWeekday:"ವಾರದ ದಿನ",csvScore:"ಅಂಕ",csvAccuracy:"ನಿಖರತೆ"},
 ml:{week:"7 ദിവസം",month:"30 ദിവസം",all:"ഏറ്റവും പുതിയ 30",historyLimit:"ഏറ്റവും പുതിയ 30 പൂർത്തിയാക്കിയ പരിശീലനങ്ങൾ മാത്രമാണ് കാണിക്കുന്നത്.",empty:"ഈ കാലയളവിൽ പരിശീലനമില്ല.",export:"ഈ കാലയളവിലെ CSV ഡൗൺലോഡ് ചെയ്യുക",count:"പരിശീലനങ്ങൾ",average:"ശരാശരി",best:"മികച്ചത്",change:"പുരോഗതിയിലെ മാറ്റം",bands:"കൃത്യതാ വിതരണം",excellent:"90–100%",good:"70–89%",developing:"50–69%",support:"50%-ൽ താഴെ",days:"പരിശീലന ദിവസങ്ങൾ",weekdays:["ഞായർ","തിങ്കൾ","ചൊവ്വ","ബുധൻ","വ്യാഴം","വെള്ളി","ശനി"],bestDate:"മികച്ച സ്കോർ നേടിയ തീയതി",weekdayAccuracy:"ശരാശരി കൃത്യത",consistency:"പരിശീലന തുടർച്ച",lastPractice:"അവസാന പരിശീലനത്തിന് ശേഷമുള്ള ദിവസങ്ങൾ",bestWeekday:"മികച്ച പരിശീലന ദിവസം",longestStreak:"ഏറ്റവും നീണ്ട പരിശീലന തുടർച്ച",trend:"കൃത്യതയുടെ പ്രവണത",focusWeekday:"കൂടുതൽ പരിശീലനം വേണ്ട ദിവസം",periodCompare:"മുൻ കാലയളവുമായി താരതമ്യം",practiceDaysChange:"മുൻ കാലയളവിലെ പരിശീലന ദിവസങ്ങളുമായുള്ള താരതമ്യം",sessionsPerDay:"സജീവ ദിവസത്തിലെ പരിശീലനങ്ങൾ",newestFirst:"പുതിയത് ആദ്യം",oldestFirst:"പഴയത് ആദ്യം",previousPage:"മുമ്പത്തേത്",nextPage:"അടുത്തത്",page:"പേജ്",of:"ൽ",pageSize:"ഓരോ പേജിലും",loadFull:"മുഴുവൻ ചരിത്രം കാണുക",fullLoaded:"മുഴുവൻ ചരിത്രവും ലോഡ് ചെയ്തു",loadingFull:"ചരിത്രം ലോഡ് ചെയ്യുന്നു…",trendUp:"പുരോഗതി",trendDown:"ശ്രദ്ധ ആവശ്യമാണ്",trendStable:"സ്ഥിരം",trendNoData:"താരതമ്യത്തിന് മതിയായ വിവരമില്ല",trendInsight:"പ്രവണതയുടെ സൂചന",currentPeriod:"നിലവിലെ കാലയളവ്",previousPeriod:"മുൻ കാലയളവ്",accuracyFilter:"കൃത്യത",allAccuracy:"എല്ലാം",above90:"90%+",above70:"70–89%",above50:"50–69%",below50:"50%-ൽ താഴെ",noMatches:"ഈ കൃത്യതാ ഫിൽട്ടറിന് അനുയോജ്യമായ പരിശീലനങ്ങളില്ല.",matches:"പൊരുത്തപ്പെടുന്ന പരിശീലനങ്ങൾ",searchDate:"തീയതി കണ്ടെത്തുക",resetFilters:"ഫിൽട്ടറുകൾ പുനഃസജ്ജമാക്കുക",csvRange:"തീയതി പരിധി",csvFilter:"കൃത്യതാ ഫിൽട്ടർ",csvGenerated:"എക്സ്പോർട്ട് സമയം",jsonExport:"JSON ഡൗൺലോഡ്",csvDate:"പരിശീലന തീയതി",csvWeekday:"ആഴ്ചയിലെ ദിവസം",csvScore:"സ്കോർ",csvAccuracy:"കൃത്യത"}
 }[language];
 const cutoff=new Date();cutoff.setHours(0,0,0,0);cutoff.setDate(cutoff.getDate()-(range==="7"?6:29));
 const filtered=sourceRecords.filter(item=>{const dateValue=new Date(item.date+"T00:00:00").getTime();return dateValue<=new Date().setHours(23,59,59,999)&&(range==="all"||dateValue>=cutoff.getTime());});
 const accuracyFiltered=filtered.filter(item=>accuracyFilter==="all"||(accuracyFilter==="90"?item.percent>=90:accuracyFilter==="70"?item.percent>=70&&item.percent<90:accuracyFilter==="50"?item.percent>=50&&item.percent<70:item.percent<50));
 const dateFiltered=accuracyFiltered.filter(item=>!dateSearch||item.date===dateSearch);
 const displayRecords=[...dateFiltered].sort((a,b)=>historyOrder==="newest"?b.date.localeCompare(a.date):a.date.localeCompare(b.date));
 const totalHistoryPages=Math.max(1,Math.ceil(displayRecords.length/pageSize));
 const visibleHistoryRecords=displayRecords.slice((historyPage-1)*pageSize,historyPage*pageSize);
 const periodLength=range==="7"?7:30;
 const previousStart=new Date(cutoff);previousStart.setDate(previousStart.getDate()-periodLength);
 const previousPeriod=range==="all"?[]:sourceRecords.filter(item=>{const dateValue=new Date(item.date+"T00:00:00").getTime();return dateValue>=previousStart.getTime()&&dateValue<cutoff.getTime();});
 const previousAverage=previousPeriod.length?Math.round(previousPeriod.reduce((sum,item)=>sum+item.percent,0)/previousPeriod.length):null;
 const rangeAverage=filtered.length?Math.round(filtered.reduce((sum,item)=>sum+item.percent,0)/filtered.length):0;
 const periodAverageChange=previousAverage===null?null:rangeAverage-previousAverage;
 const periodTrend=periodAverageChange===null?labels.trendNoData:periodAverageChange>=5?labels.trendUp:periodAverageChange<=-5?labels.trendDown:labels.trendStable;
 const rangeBest=filtered.length?Math.max(...filtered.map(item=>item.percent)):0;
 const bestRecord=filtered.find(item=>item.percent===rangeBest);
 const activePracticeDays=new Set(filtered.map(item=>item.date)).size;
 const previousPracticeDays=new Set(previousPeriod.map(item=>item.date)).size;
 const practicesPerActiveDay=activePracticeDays?Math.round(filtered.length/activePracticeDays*10)/10:0;
 const practiceDaysChange=range==="all"?null:activePracticeDays-previousPracticeDays;
 const sortedPracticeDates=[...new Set(filtered.map(item=>item.date))].sort();
 let longestPracticeStreak=0,currentPracticeStreak=0,previousPracticeDay:number|null=null;
 sortedPracticeDates.forEach(date=>{const [year,month,day]=date.split("-").map(Number);const dayValue=Math.floor(Date.UTC(year,month-1,day)/86400000);currentPracticeStreak=previousPracticeDay!==null&&dayValue===previousPracticeDay+1?currentPracticeStreak+1:1;longestPracticeStreak=Math.max(longestPracticeStreak,currentPracticeStreak);previousPracticeDay=dayValue;});
 const earliestPracticeDate=filtered.length?Math.min(...filtered.map(item=>new Date(item.date+"T00:00:00").getTime())):cutoff.getTime();
 const todayStart=new Date();todayStart.setHours(0,0,0,0);
 const consistencyDays=range==="7"?7:range==="30"?30:Math.max(1,Math.floor((todayStart.getTime()-earliestPracticeDate)/86400000)+1);
 const consistencyPercent=Math.min(100,Math.round(activePracticeDays/consistencyDays*100));
 const lastPracticeDate=filtered.length?Math.max(...filtered.map(item=>new Date(item.date+"T00:00:00").getTime())):null;
 const daysSinceLastPractice=lastPracticeDate===null?null:Math.max(0,Math.floor((todayStart.getTime()-lastPracticeDate)/86400000));
 const progressChange=filtered.length>1?Math.round(filtered[0].percent-filtered[filtered.length-1].percent):null;
 const distribution=[{label:labels.excellent,count:filtered.filter(item=>item.percent>=90).length},{label:labels.good,count:filtered.filter(item=>item.percent>=70&&item.percent<90).length},{label:labels.developing,count:filtered.filter(item=>item.percent>=50&&item.percent<70).length},{label:labels.support,count:filtered.filter(item=>item.percent<50).length}];
 const chronologicalTrend=[...filtered].reverse();
 const trendBuckets:Array<{date:string;endDate?:string;percent:number;score:number;total:number}>=chronologicalTrend.length<=60?chronologicalTrend.map(item=>({...item,endDate:item.date})):Array.from({length:60},(_,index)=>{const start=Math.floor(index*chronologicalTrend.length/60),end=Math.floor((index+1)*chronologicalTrend.length/60),items=chronologicalTrend.slice(start,end),average=Math.round(items.reduce((sum,item)=>sum+item.percent,0)/Math.max(1,items.length));return {date:items[0]?.date??"",endDate:items[items.length-1]?.date??"",percent:average,score:0,total:0};});
 const weekdayStats=labels.weekdays.map((day,index)=>{const matches=filtered.filter(item=>{const [year,month,date]=item.date.split("-").map(Number);return new Date(year,month-1,date).getDay()===index;});return {day,count:matches.length,accuracy:matches.length?Math.round(matches.reduce((sum,item)=>sum+item.percent,0)/matches.length):null};});
 const strongestWeekday=weekdayStats.filter(item=>item.accuracy!==null).reduce<(typeof weekdayStats)[number]|null>((best,item)=>!best||item.accuracy!>best.accuracy!?item:best,null);
 const focusWeekday=weekdayStats.filter(item=>item.accuracy!==null).reduce<(typeof weekdayStats)[number]|null>((worst,item)=>!worst||item.accuracy!<worst.accuracy!?item:worst,null);
 const exportJson=()=>{const payload={export_version:2,schema:"vattams.practice-history-export",application:"VATTAMS Abacus Championship",title:heading,exported_at:new Date().toISOString(),timezone:"Asia/Kolkata",export_scope:"records matching the active date, accuracy and exact-date filters",records_exported:displayRecords.length,records_available_after_date_range:filtered.length,filters:{date_range:dateSearch||(range==="7"?"7 days":range==="30"?"30 days":"latest 30"),date_window:{from:sortedPracticeDates[0]??null,through:sortedPracticeDates[sortedPracticeDates.length-1]??null},accuracy:accuracyFilter,date_search:dateSearch||null,sort:historyOrder},summary:{practice_count:filtered.length,average_accuracy_percent:rangeAverage,best_accuracy_percent:rangeBest,best_date:bestRecord?.date??null,consistency_percent:consistencyPercent,active_practice_days:activePracticeDays,practices_per_active_day:practicesPerActiveDay,longest_practice_streak_days:longestPracticeStreak,days_since_last_practice:daysSinceLastPractice,accuracy_change_vs_previous_period_percentage_points:periodAverageChange,practice_days_change_vs_previous_period:practiceDaysChange,practice_trend:periodTrend,accuracy_distribution:distribution.map(item=>({band:item.label,count:item.count})),weekday_performance:weekdayStats.map(item=>({weekday:item.day,practice_count:item.count,average_accuracy_percent:item.accuracy})),strongest_weekday:strongestWeekday?{weekday:strongestWeekday.day,average_accuracy_percent:strongestWeekday.accuracy}:null,focus_weekday:focusWeekday?{weekday:focusWeekday.day,average_accuracy_percent:focusWeekday.accuracy}:null},records:displayRecords.map(item=>({date:item.date,weekday:labels.weekdays[new Date(Number(item.date.slice(0,4)),Number(item.date.slice(5,7))-1,Number(item.date.slice(8,10))).getDay()],score:item.score,total:item.total,accuracy_percent:item.percent}))};const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json;charset=utf-8"}));const link=document.createElement("a");link.href=url;link.download="vattams-practice-history-"+(dateSearch||range+"-days")+"-"+(accuracyFilter==="all"?"all-accuracy":accuracyFilter==="90"?"90-plus":accuracyFilter==="70"?"70-89":accuracyFilter==="50"?"50-69":"below-50")+".json";document.body.appendChild(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);};const exportRange=()=>{const cell=(value:unknown)=>{const raw=String(value??"");const safe=/^[\s]*[=+@\-\t\r]/.test(raw)?"'"+raw:raw;return '"' + safe.replace(/"/g,'""') + '"' ;};const accuracyLabel=accuracyFilter==="all"?labels.allAccuracy:accuracyFilter==="90"?labels.above90:accuracyFilter==="70"?labels.above70:accuracyFilter==="50"?labels.above50:labels.below50;const rangeLabel=range==="7"?labels.week:range==="30"?labels.month:labels.all;const exportTimestamp=new Date().toISOString();const summaryRows:Array<Array<string|number>>=[["Export version",2],["Application","VATTAMS Abacus Championship"],["Timezone","Asia/Kolkata"],["Export scope","Active date, accuracy and exact-date filters"],["Records after date range",filtered.length],["Records after accuracy filter",accuracyFiltered.length],["Records after exact-date filter",displayRecords.length],[labels.csvRange,dateSearch||rangeLabel],[ "Practice date window",(sortedPracticeDates[0]??"—")+" to "+(sortedPracticeDates[sortedPracticeDates.length-1]??"—")],[labels.csvFilter,accuracyLabel],[labels.csvGenerated,exportTimestamp],[labels.count,filtered.length],[labels.average,rangeAverage+"%"],[labels.best,rangeBest+"%"],[labels.bestDate,bestRecord?.date??"—"],[labels.consistency,consistencyPercent+"%"],[labels.days,activePracticeDays],[labels.sessionsPerDay,practicesPerActiveDay],[labels.longestStreak,longestPracticeStreak],[labels.lastPractice,daysSinceLastPractice??"—"],[labels.periodCompare,periodAverageChange===null?"—":periodAverageChange+" pp"],[labels.practiceDaysChange,practiceDaysChange===null?"—":practiceDaysChange],[labels.trend,periodTrend],...distribution.map(item=>[item.label,item.count]),...weekdayStats.map(item=>[item.day,item.count,item.accuracy===null?"—":item.accuracy+"%"])];const csv="\uFEFF"+[[heading],...summaryRows,[],[labels.csvDate,labels.csvWeekday,labels.csvScore,labels.csvAccuracy],...displayRecords.map(item=>{const [year,month,day]=item.date.split("-").map(Number);return [item.date,labels.weekdays[new Date(year,month-1,day).getDay()],item.score+"/"+item.total,item.percent+"%"];})].map(row=>row.map(cell).join(",")).join("\r\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const link=document.createElement("a");link.href=url;link.download="vattams-practice-history-"+(dateSearch||range+"-days")+"-"+(accuracyFilter==="all"?"all-accuracy":accuracyFilter==="90"?"90-plus":accuracyFilter==="70"?"70-89":accuracyFilter==="50"?"50-69":"below-50")+".csv";document.body.appendChild(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);};
 return <div className="learning-history"><div className="weekly-goal-head"><h4>{heading}</h4><div className="history-range-controls"><button type="button" className={range==="7"?"active": "secondary"} onClick={()=>{setRange("7");setHistoryPage(1);}}>{labels.week}</button><button type="button" className={range==="30"?"active":"secondary"} onClick={()=>{setRange("30");setHistoryPage(1);}}>{labels.month}</button><button type="button" className={range==="all"?"active":"secondary"} onClick={()=>{setRange("all");setHistoryPage(1);}}>{labels.all}</button></div></div><p className="form-note">{fullHistory?labels.fullLoaded:labels.historyLimit}</p><div className="history-range-controls" aria-label={labels.accuracyFilter}><span>{labels.accuracyFilter}:</span>{(["all","90","70","50","below50"] as const).map(value=><button key={value} type="button" className={accuracyFilter===value?"active":"secondary"} onClick={()=>{setAccuracyFilter(value);setHistoryPage(1);}}>{value==="all"?labels.allAccuracy:value==="90"?labels.above90:value==="70"?labels.above70:value==="50"?labels.above50:labels.below50}</button>)}<small>{labels.matches}: {displayRecords.length}</small><label style={{display:"flex",alignItems:"center",gap:6}}>{labels.searchDate}<input type="date" value={dateSearch} onChange={event=>{setDateSearch(event.target.value);setHistoryPage(1);}}/></label>{dateSearch&&<button type="button" className="secondary" onClick={()=>{setDateSearch("");setHistoryPage(1);}}>×</button>}<button type="button" className="secondary" onClick={()=>{setRange("30");setAccuracyFilter("all");setDateSearch("");setHistoryOrder("newest");setPageSize(20);setHistoryPage(1);}}>{labels.resetFilters}</button></div><div className="history-range-controls"><button type="button" className="secondary" onClick={()=>{setHistoryPage(1);void loadFullHistory();}} disabled={loadingFullHistory||!!fullHistory||mode==="guardian"&&!registrationId}>{loadingFullHistory?labels.loadingFull:fullHistory?labels.fullLoaded:labels.loadFull}</button></div>{historyError&&<p className="form-note" role="alert">{historyError}</p>}{filtered.length? <><div className="learning-stats history-range-summary"><article><small>{labels.count}</small><strong>{filtered.length}</strong></article><article><small>{labels.average}</small><strong>{rangeAverage}%</strong></article><article><small>{labels.best}</small><strong>{rangeBest}%</strong></article><article><small>{labels.bestDate}</small><strong>{bestRecord?.date??"—"}</strong></article><article><small>{labels.consistency}</small><strong>{consistencyPercent}%</strong></article><article><small>{labels.longestStreak}</small><strong>{longestPracticeStreak}</strong></article><article><small>{labels.lastPractice}</small><strong>{daysSinceLastPractice===null?"—":daysSinceLastPractice}</strong></article><article><small>{labels.bestWeekday}</small><strong>{strongestWeekday?strongestWeekday.day+" · "+strongestWeekday.accuracy+"%":"—"}</strong></article><article><small>{labels.focusWeekday}</small><strong>{focusWeekday?focusWeekday.day+" · "+focusWeekday.accuracy+"%":"—"}</strong></article><article><small>{labels.periodCompare}</small><strong>{periodAverageChange===null?"—":(periodAverageChange>0?"+":"")+periodAverageChange+"%"}</strong></article><article><small>{labels.trendInsight}</small><strong>{periodTrend}</strong></article><article><small>{labels.practiceDaysChange}</small><strong>{practiceDaysChange===null?"—":(practiceDaysChange>0?"+":"")+practiceDaysChange}</strong></article><article><small>{labels.sessionsPerDay}</small><strong>{practicesPerActiveDay.toFixed(1)}</strong></article><article><small>{labels.change}</small><strong>{progressChange===null?"—":(progressChange>0?"+":"")+progressChange+"%"}</strong></article></div>{range!=="all"&&<section className="practice-calendar" aria-label={labels.practiceDaysChange}><h4>{labels.practiceDaysChange}</h4><div style={{display:"grid",gap:10}}><div><div style={{display:"flex",justifyContent:"space-between",gap:8}}><small>{labels.currentPeriod}</small><strong>{activePracticeDays}/{range==="7"?7:30}</strong></div><div style={{height:8,background:"var(--surface-muted, #e5e7eb)",borderRadius:8,overflow:"hidden"}}><div style={{height:"100%",width:Math.min(100,activePracticeDays/(range==="7"?7:30)*100)+"%",background:"var(--accent, #e87924)",borderRadius:8}}/></div></div><div><div style={{display:"flex",justifyContent:"space-between",gap:8}}><small>{labels.previousPeriod}</small><strong>{previousPracticeDays}/{range==="7"?7:30}</strong></div><div style={{height:8,background:"var(--surface-muted, #e5e7eb)",borderRadius:8,overflow:"hidden"}}><div style={{height:"100%",width:Math.min(100,previousPracticeDays/(range==="7"?7:30)*100)+"%",background:"var(--accent, #e87924)",opacity:.55,borderRadius:8}}/></div></div></div></section>}<section className="practice-calendar history-trend"><h4>{labels.trend}</h4><div role="img" aria-label={labels.trend} style={{display:"flex",alignItems:"flex-end",gap:4,height:104,padding:"8px 2px"}}>{trendBuckets.map((item,index)=><div key={item.date+"-trend-"+index} title={(item.endDate&&item.endDate!==item.date?item.date+" – "+item.endDate:item.date)+" · "+item.percent+"%"+(chronologicalTrend.length>60?" average":"")} style={{flex:1,minWidth:3,maxWidth:24,height:Math.max(4,Math.min(100,item.percent))+"%",borderRadius:"4px 4px 0 0",background:"var(--accent, #e87924)",opacity:0.35+item.percent/150}}/>)}</div><small>{filtered[filtered.length-1]?.date} → {filtered[0]?.date}</small></section><div className="history-range-controls"><span className="form-note">{labels.pageSize}</span>{([10,20,50] as const).map(size=><button key={size} type="button" className={pageSize===size?"active":"secondary"} aria-pressed={pageSize===size} onClick={()=>{setPageSize(size);setHistoryPage(1);}}>{size}</button>)}<button type="button" className={historyOrder==="newest"?"active":"secondary"} onClick={()=>{setHistoryOrder("newest");setHistoryPage(1);}}>{labels.newestFirst}</button><button type="button" className={historyOrder==="oldest"?"active":"secondary"} onClick={()=>{setHistoryOrder("oldest");setHistoryPage(1);}}>{labels.oldestFirst}</button><button type="button" className="secondary" onClick={exportRange}>{labels.export}</button><button type="button" className="secondary" onClick={exportJson}>{labels.jsonExport}</button></div>{visibleHistoryRecords.map((item,index)=><article key={item.date+"-"+index}><span>{item.date}</span><div className="learning-progress-track"><i style={{width:Math.max(0,Math.min(100,item.percent))+"%"}}/></div><strong>{item.score}/{item.total} · {item.percent}%</strong></article>)}{displayRecords.length===0&&<p className="form-note">{labels.noMatches}</p>}<div className="history-range-controls"><button type="button" className="secondary" disabled={historyPage<=1} onClick={()=>setHistoryPage(p=>Math.max(1,p-1))}>{labels.previousPage}</button><small>{labels.page} {historyPage} {labels.of} {totalHistoryPages}</small><button type="button" className="secondary" disabled={historyPage>=totalHistoryPages} onClick={()=>setHistoryPage(p=>Math.min(totalHistoryPages,p+1))}>{labels.nextPage}</button></div><section className="practice-calendar history-distribution"><h4>{labels.bands}</h4><div className="learning-stats">{distribution.map(item=><article key={item.label}><small>{item.label}</small><strong>{item.count}</strong></article>)}</div></section><section className="practice-calendar history-weekdays"><h4>{labels.days}</h4><div className="learning-stats">{weekdayStats.map(item=><article key={item.day}><small>{item.day}</small><strong>{item.count}</strong><small>{labels.weekdayAccuracy}: {item.accuracy===null?"—":item.accuracy+"%"}</small></article>)}</div></section></>:<p>{labels.empty}</p>}</div>;
}

function StudentLearningDashboard() {
  const { language } = useLanguage();
  const L = learningLabels[language];
  const [progress,setProgress]=useState<PracticeProgress|null>(null);
  const [weakAreas,setWeakAreas]=useState<PracticeWeakArea[]>([]);
  const [loading,setLoading]=useState(true),[error,setError]=useState("");
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let active=true;
    async function load(){
      if(!supabase){if(active){setError("Sign in to view your learning progress.");setLoading(false);}return;}
      setLoading(true);setError("");
      const {data,error:invokeError}=await supabase.functions.invoke("abacus-exam-engine",{body:{action:"get_practice_progress"}});
      if(!active)return;
      if(invokeError||data?.error){setError(data?.error??invokeError?.message??"Progress is temporarily unavailable.");setProgress(null);}
      else {
        setProgress(data?.result as PracticeProgress);
        const {data:weakData,error:weakError}=await supabase.functions.invoke("abacus-exam-engine",{body:{action:"get_practice_weak_areas"}});
        if(active) setWeakAreas(!weakError && Array.isArray(weakData?.result) ? weakData.result as PracticeWeakArea[] : []);
      }
      setLoading(false);
    }
    void load();return ()=>{active=false;};
  },[refresh]);
  const insight = (() => {
    const records = progress?.recent ?? [];
    const LInsight = performanceInsightLabels[language];
    if (records.length < 3) return LInsight.insufficient;
    const latest = records.slice(0, Math.min(5, records.length));
    const previous = records.slice(latest.length, Math.min(latest.length * 2, records.length));
    const average = (items: typeof records) => items.reduce((sum, item) => sum + Number(item.percent || 0), 0) / items.length;
    const latestAverage = average(latest);
    if (latestAverage >= 90) return LInsight.strong;
    if (!previous.length) return latestAverage >= 70 ? LInsight.steady : LInsight.focus;
    const change = latestAverage - average(previous);
    return change >= 5 ? LInsight.improving : change <= -5 ? LInsight.focus : LInsight.steady;
  })();
  const badges = progress ? [
    {name:L.first,description:L.firstDesc,earned:progress.completed_practices>=1},
    {name:L.consistency,description:L.consistencyDesc,earned:progress.practice_days>=5},
    {name:L.dedicated,description:L.dedicatedDesc,earned:progress.completed_practices>=10},
    {name:L.perfect,description:L.perfectDesc,earned:progress.recent.some(x=>x.percent===100)}
  ] : [];
  return <section className="learning-dashboard" aria-labelledby="learning-dashboard-title">
    <div className="learning-dashboard-head"><div><p className="eyebrow">{L.journey}</p><h3 id="learning-dashboard-title">{L.title}</h3><p>{L.subtitle}</p></div><div className="learning-dashboard-actions">{progress&&<><button type="button" className="secondary" onClick={()=>downloadStudentWeeklyPdf(progress,language)}>{language==="ta"?"வாராந்திர PDF அறிக்கை":language==="hi"?"साप्ताहिक PDF रिपोर्ट":language==="te"?"వారపు PDF నివేదిక":language==="kn"?"ವಾರದ PDF ವರದಿ":language==="ml"?"പ്രതിവാര PDF റിപ്പോർട്ട്":"Weekly PDF report"}</button><button type="button" className="secondary" onClick={()=>downloadStudentMonthlyPdf(progress,language)}>{language==="ta"?"மாதாந்திர PDF பதிவிறக்கு":language==="hi"?"मासिक PDF डाउनलोड करें":language==="te"?"నెలవారీ PDF డౌన్‌లోడ్":language==="kn"?"ಮಾಸಿಕ PDF ಡೌನ್‌లోಡ್":"Monthly PDF report"}</button><button type="button" className="secondary" onClick={()=>downloadStudentPracticeCsv(progress,language)}>{language==="ta"?"பயிற்சி CSV":language==="hi"?"अभ्यास CSV":language==="te"?"ప్రాక్టీస్ CSV":language==="kn"?"ಅಭ್ಯಾಸ CSV":language==="ml"?"പരിശീലന CSV":"Export CSV"}</button></>}<button type="button" className="secondary" onClick={()=>setRefresh(v=>v+1)} disabled={loading}>{L.refresh}</button></div></div>
    {loading?<p>{L.loading}</p>:error?<p role="alert" className="form-error">{error}</p>:progress&&<>
      <div className="learning-stats">
        <article><small>{L.completed}</small><strong>{progress.completed_practices}</strong></article>
        <article><small>{L.days}</small><strong>{progress.practice_days}</strong></article>
        <article><small>{L.average}</small><strong>{progress.average_percent}%</strong></article>
        <article><small>{L.best}</small><strong>{progress.best_score}/{progress.best_total}</strong></article>
      </div>
      <article className="info-card learning-insight" aria-live="polite"><h4>{performanceInsightLabels[language].title}</h4><p>{insight}</p><small>Based on recent daily practice scores · not an official competition assessment.</small></article>
      {(() => {const report=getWeeklyPracticeSummary(progress.recent),labels=weeklyReportLabels[language];return <section className="practice-calendar weekly-visual"><h4>{labels.title}</h4><div className="weekly-visual-grid"><div><span>{labels.thisWeek} · {labels.average}</span><strong>{report.currentAverage===null?"—":report.currentAverage+"%"}</strong><div className="learning-progress-track"><i style={{width:Math.max(0,Math.min(100,report.currentAverage??0))+"%"}}/></div><small>{labels.practices}: {report.currentCount}</small></div><div><span>{labels.lastWeek} · {labels.average}</span><strong>{report.previousAverage===null?"—":report.previousAverage+"%"}</strong><div className="learning-progress-track"><i style={{width:Math.max(0,Math.min(100,report.previousAverage??0))+"%"}}/></div><small>{labels.practices}: {report.previousCount}</small></div></div><p className="form-note">{report.change===null?labels.notEnough:labels.change+": "+(report.change>0?"+":"")+report.change+"% · "+(report.change>=5?labels.improved:report.change<=-5?labels.declined:labels.steady)}</p></section>;})()}
      {(() => {const trend=getFourWeekPracticeTrend(progress.recent),labels=fourWeekTrendLabels[language];return <><section className="practice-calendar four-week-trend"><h4>{labels.title}</h4><div className="four-week-trend-grid">{trend.map((week,index)=><article key={index}><small>{labels.periods[index]}</small><strong>{week.average===null?"—":week.average+"%"}</strong><div className="learning-progress-track"><i style={{width:Math.max(0,Math.min(100,week.average??0))+"%"}}/></div><small>{week.count} {labels.practices}</small></article>)}</div>{trend.every(week=>week.average===null)&&<p className="form-note">{labels.empty}</p>}</section><WeeklyAccuracyGoal records={progress.recent} language={language}/></>;})()}
      {(() => {const count=getWeeklyPracticeSummary(progress.recent).currentCount,goal=5,labels=weeklyGoalLabels[language];return <section className="weekly-goal" aria-label={labels.title}><div className="weekly-goal-head"><div><h4>{labels.title}</h4><small>{labels.target}</small></div><strong>{Math.min(goal,count)}/{goal}</strong></div><div className="learning-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(goal,count)}><i style={{width:Math.min(100,count/goal*100)+"%"}}/></div><p>{count>=goal?labels.done:Math.max(0,goal-count)+" "+labels.remaining}</p><small>{labels.note}</small></section>;})()}
      {(() => {const active=getMonthlyPracticeSummary(progress.recent).activeDays,goal=20,labels=monthlyGoalLabels[language];return <section className="weekly-goal monthly-goal" aria-label={labels.title}><div className="weekly-goal-head"><div><h4>{labels.title}</h4><small>{labels.target}</small></div><strong>{Math.min(goal,active)}/{goal}</strong></div><div className="learning-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(goal,active)}><i style={{width:Math.min(100,active/goal*100)+"%"}}/></div><p>{active>=goal?labels.done:Math.max(0,goal-active)+" "+labels.remaining}</p><small>{labels.note}</small></section>;})()}
      <section className="weak-area-panel"><div><h4>{weakAreaLabels[language].title}</h4><p className="form-note">{weakAreaLabels[language].subtitle}</p></div>{weakAreas.length ? <div className="weak-area-grid">{weakAreas.map(area=>{const label=weakAreaLabels[language][area.operation as "addition"|"subtraction"|"multiplication"|"division"]??area.operation;return <article key={area.operation}><div className="weak-area-head"><strong>{label}</strong><b>{area.accuracy}%</b></div><div className="learning-progress-track"><i style={{width:Math.max(0,Math.min(100,area.accuracy))+"%"}}/></div><small>{weakAreaLabels[language].correct}: {area.correct} · {weakAreaLabels[language].incorrect}: {area.incorrect} · {area.attempted} total</small></article>;})}</div> : <p>{weakAreaLabels[language].empty}</p>}</section>{weakAreas.length>0?(()=>{const weakest=[...weakAreas].sort((a,b)=>a.accuracy-b.accuracy)[0],op=weakest.operation as "addition"|"subtraction"|"multiplication"|"division";return <article className="info-card learning-insight"><h4>{focusPlanLabels[language].title} · {weakAreaLabels[language][op]??weakest.operation}</h4><p>{focusPlanLabels[language].tip[op]}</p><small>{weakest.accuracy}% accuracy · based on submitted practice answers.</small></article>;})():<article className="info-card learning-insight"><h4>{focusPlanLabels[language].title}</h4><p>{focusPlanLabels[language].empty}</p></article>}<OperationAccuracyGoal areas={weakAreas} language={language}/>
      <div className="learning-badges"><h4>{L.milestones}</h4><div className="learning-badge-grid">{badges.map(b=><article key={b.name} className={b.earned?"earned":""}><span aria-hidden="true">{b.earned?"★":"☆"}</span><div><strong>{b.name}</strong><small>{b.description}</small></div><b>{b.earned?L.earned:L.progress}</b></article>)}</div></div>{badges.some(b=>b.earned)&&<button type="button" className="secondary" onClick={()=>downloadStudentAchievementCertificate(progress,badges.filter(b=>b.earned).map(b=>b.name),language)}>{achievementCertificateLabels[language].title} · {achievementCertificateLabels[language].print}</button>}
      <section className="practice-calendar"><h4>{practiceCalendarLabels[language]}</h4><div className="practice-streak-stats"><div><small>{practiceStreakLabels[language].streak}</small><strong>{getPracticeStreak(progress.recent).streak}</strong></div><div><small>{practiceStreakLabels[language].active}</small><strong>{getPracticeStreak(progress.recent).activeDays}/30</strong></div></div><div className="learning-badge-grid streak-milestones"><h4>{streakMilestoneLabels[language].title}</h4>{[3,7,14,30].map(days=><article key={days} className={getPracticeStreak(progress.recent).streak>=days?"earned":""}><span aria-hidden="true">{getPracticeStreak(progress.recent).streak>=days?"★":"☆"}</span><div><strong>{streakMilestoneLabels[language].days(days)}</strong><small>{getPracticeStreak(progress.recent).streak>=days?streakMilestoneLabels[language].earned:days-getPracticeStreak(progress.recent).streak+" days to go"}</small></div></article>)}</div><div className="practice-calendar-grid" role="group" aria-label={practiceCalendarLabels[language]}>{getPracticeCalendarDays(progress.recent).map(day=><span key={day.date} className={day.record?"practice-day completed":"practice-day"} title={day.date+(day.record?" · "+day.record.score+"/"+day.record.total:" · No practice")} aria-label={day.date+(day.record?" · completed":" · no practice")}>{day.record?"✓":""}</span>)}</div><p className="form-note">Completed days are marked. Empty days mean no submitted practice was recorded.</p></section>
      <FilterablePracticeHistory records={progress.recent} language={language} heading={L.history}/>
      <p className="form-note">{L.disclaimer}</p>
    </>}
  </section>;
}

function StudentExamRoom() {
  const { t } = useLanguage();
  const [competitionId, setCompetitionId] = useState("");
  const [competitions, setCompetitions] = useState<CompetitionEntry[]>([]);
  const [loadingCompetitions, setLoadingCompetitions] = useState(false);
  const [session, setSession] = useState<ExamSession | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [versions, setVersions] = useState<Record<string, number>>({});
  const [pending, setPending] = useState<Record<string, QueuedAnswer>>({});
  const [remaining, setRemaining] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const { data } = supabase.auth.onAuthStateChange((_event, current) => {
      if (active) setSignedIn(Boolean(current?.user));
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => { window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline); };
  }, []);

  useEffect(() => {
    if (!session || submitted) return;
    const serverOffset = new Date(session.server_now).getTime() - Date.now();
    const deadline = new Date(session.deadline_at).getTime();
    const update = () => setRemaining(Math.max(0, Math.ceil((deadline - (Date.now() + serverOffset)) / 1000)));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [session, submitted]);

  useEffect(() => {
    if (!session) return;
    try {
      const saved = localStorage.getItem("vattams-abacus-exam-" + session.attempt_id);
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, QueuedAnswer>;
        setPending(parsed);
        setAnswers(Object.fromEntries(Object.entries(parsed).map(([id, value]) => [id, value.response])));
        setVersions(Object.fromEntries(Object.entries(parsed).map(([id, value]) => [id, value.response_version])));
      }
    } catch { setError(t("examOfflineRead")); }
  }, [session?.attempt_id]);

  useEffect(() => {
    if (!signedIn || !supabase) { setCompetitions([]); return; }
    let active = true;
    setLoadingCompetitions(true);
    supabase.functions.invoke("abacus-exam-engine", { body: { action: "list_my_competitions" } })
      .then(({ data, error: invokeError }) => {
        if (!active) return;
        if (invokeError || data?.error) {
          setError(invokeError?.message ?? data.error);
          setCompetitions([]);
        } else {
          const entries = Array.isArray(data?.result) ? data.result as CompetitionEntry[] : [];
          setCompetitions(entries);
          if (!competitionId && entries.length === 1) setCompetitionId(entries[0].competition_id);
        }
      })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : "Unable to load your competitions."); })
      .finally(() => { if (active) setLoadingCompetitions(false); });
    return () => { active = false; };
  }, [signedIn]);

  async function invokeExam(payload: Record<string, unknown>) {
    if (!supabase) throw new Error("Participant authentication is not configured.");
    const { data, error: invokeError } = await supabase.functions.invoke("abacus-exam-engine", { body: payload });
    if (invokeError) {
      let detail = invokeError.message || "Exam service request failed.";
      const response = (invokeError as unknown as { context?: unknown }).context;
      if (response instanceof Response) {
        try {
          const body = await response.clone().json() as { error?: string; message?: string; details?: string };
          detail = body.error || body.message || body.details || detail;
        } catch { /* Keep the SDK message when the response is not JSON. */ }
        if (response.status) detail += " (HTTP " + response.status + ")";
      }
      throw new Error(detail);
    }
    if (data?.error) throw new Error(data.error);
    return data?.result;
  }

  async function startOrResumeFor(id: string) {
    setCompetitionId(id);
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await invokeExam({ action: "start_or_resume", competition_id: id });
      if (!result?.attempt_id || !Array.isArray(result.questions)) throw new Error(t("examIncomplete"));
      setSession(result as ExamSession);
      setSubmitted(false);
      setMessage(t("examRestored"));
    } catch (e) { setError(e instanceof Error ? e.message : t("examStartFailed")); }
    finally { setBusy(false); }
  }


  function updateAnswer(questionId: string, value: string) {
    const nextVersion = (versions[questionId] ?? 0) + 1;
    const queued = { response: value, response_version: nextVersion, client_saved_at: new Date().toISOString() };
    setAnswers(current => ({ ...current, [questionId]: value }));
    setVersions(current => ({ ...current, [questionId]: nextVersion }));
    setPending(current => {
      const next = { ...current, [questionId]: queued };
      if (session) {
        try { localStorage.setItem("vattams-abacus-exam-" + session.attempt_id, JSON.stringify(next)); }
        catch { setError(t("examSavedLocal")); }
      }
      return next;
    });
  }

  async function flushPending() {
    if (!session) return;
    const entries = Object.entries(pending);
    for (const [questionId, item] of entries) {
      await invokeExam({
        action: "save_response", attempt_id: session.attempt_id, question_id: questionId,
        response: item.response, response_version: item.response_version, client_saved_at: item.client_saved_at
      });
      setPending(current => {
        const next = { ...current };
        if (next[questionId]?.response_version === item.response_version) delete next[questionId];
        try { localStorage.setItem("vattams-abacus-exam-" + session.attempt_id, JSON.stringify(next)); } catch { /* keep server copy */ }
        return next;
      });
    }
  }

  useEffect(() => {
    if (!session || !online || submitted || Object.keys(pending).length === 0) return;
    const timer = window.setTimeout(() => {
      flushPending().then(() => setMessage(t("examSavedServer")))
        .catch(e => setError(e instanceof Error ? e.message : t("examAutosaveFailed")));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [session, online, pending, submitted]);

  useEffect(() => {
    if (!session || remaining !== 0 || !online || submitted || busy) return;
    let active = true;
    setBusy(true);
    setError("");
    setMessage(t("examTimeUpSending"));
    (async () => {
      try {
        await flushPending();
        await invokeExam({ action: "submit", attempt_id: session.attempt_id });
        if (!active) return;
        setSubmitted(true);
        setMessage(t("examExpiredModeration"));
        try { localStorage.removeItem("vattams-abacus-exam-" + session.attempt_id); } catch { /* no-op */ }
      } catch (e) {
        if (!active) return;
        setError(e instanceof Error ? e.message : t("examAutoSubmitFailed"));
      } finally {
        if (active) setBusy(false);
      }
    })();
    return () => { active = false; };
  }, [session, remaining, online, submitted, busy]);

  async function submitExam() {
    if (!session || !online || submitted || remaining === 0) return;
    if (!window.confirm(t("examConfirmSubmit"))) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await flushPending();
      await invokeExam({ action: "submit", attempt_id: session.attempt_id });
      setSubmitted(true);
      setMessage(t("examReceivedModeration"));
      try { localStorage.removeItem("vattams-abacus-exam-" + session.attempt_id); } catch { /* no-op */ }
    } catch (e) { setError(e instanceof Error ? e.message : t("examSubmitFailed")); }
    finally { setBusy(false); }
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return m + ":" + s;
  };

  return <div className="panel exam-room">
    <p className="eyebrow">{t("examEyebrow")}</p>
    <h2>{t("examTitle")}</h2>
    {!supabaseConfigured || !supabase ? <p className="form-error">{t("examAuthNotConfigured")}</p> :
      !signedIn ? <><p>{t("examSignIn")}</p><button className="secondary" onClick={() => window.dispatchEvent(new CustomEvent("abacus:navigate", { detail: "account" }))}>{t("examGoSignIn")}</button></> :
      !session ? <div className="auth-form">
        <h3>{t("examList")}</h3>
        {loadingCompetitions ? <p>{t("examLoading")}</p> : competitions.length === 0 ? <p>{t("examEmpty")}</p> : <><StudentLearningDashboard /><div className="competition-entry-list">{competitions.map(entry => <article className="info-card" key={entry.competition_id}>
            <span className="card-number">{entry.age_group ?? t("examParticipant")}</span>
            <h3>{entry.title}</h3>
            {entry.description && <p>{entry.description}</p>}
            <p><strong>{t("examEligibility")}</strong> {entry.eligibility_status.replaceAll("_", " ")} · <strong>{t("examRegistration")}</strong> {entry.registration_status.replaceAll("_", " ")}</p>
            <p>{entry.starts_at ? t("examStarts") + " " + new Date(entry.starts_at).toLocaleString() : t("examScheduleTBA")}</p>
            <button className="primary" disabled={busy || !online || !entry.can_start} onClick={() => { setCompetitionId(entry.competition_id); void startOrResumeFor(entry.competition_id); }}>
              {entry.can_start ? t("examStart") : t("examClosed")}
            </button>
            <StudentDailyPractice competitionId={entry.competition_id} />
          </article>)}</div></>}
        
        <p className="form-note">{t("examServerListNote")}</p>
      </div> :
      <>
        <div className="exam-status-row">
          <span className={online ? "connection-state connected" : "connection-state"}>{online ? "● " + t("examConnected") : "● " + t("examOffline")}</span>
          <strong className="exam-clock" aria-live="off">{remaining === null ? "--:--" : formatTime(remaining)}</strong>
        </div>
        <p className="form-note">{t("examDeadline")} {new Date(session.deadline_at).toLocaleString()} · {t("examAttempt")}: {session.attempt_id}</p>
        {remaining === 0 && <p role="alert" className="form-error">{t("examDeadlinePassed")}</p>}
        <div className="exam-question-list">
          {session.questions.map((item) => <ExamQuestionCard key={item.question_id} item={item}
            answer={answers[item.question_id] ?? ""} waiting={Boolean(pending[item.question_id])}
            disabled={submitted || remaining === 0}
            onAnswer={value => updateAnswer(item.question_id, value)} />)}
        </div>
        <div className="exam-actions">
          <button className="secondary" onClick={() => void flushPending().then(() => setMessage(t("examSavedServer"))).catch(e => setError(e.message))} disabled={busy || !online || Object.keys(pending).length === 0}>{t("examSave")}</button>
          <button className="primary" onClick={() => void submitExam()} disabled={busy || !online || submitted || remaining === 0}>{busy ? t("examSubmitting") : submitted ? t("examSubmitted") : t("examSubmit")}</button>
        </div>
        <p className="form-note">{t("examLocalPending")}</p>
      </>
    }
    {message && <p role="status" className="form-success">{message}</p>}
    {error && <p role="alert" className="form-error">{error}</p>}
  </div>;
}

function HelpInfo() {
  const { t } = useLanguage();
  const sections = [
    { id: "01", title: "Before registration", points: ["Check the published eligibility requirements and competition dates.", "A guardian must create the registration request and complete the consent form.", "Use a valid guardian email address and Indian mobile number for registration communication."] },
    { id: "02", title: "Payment & verification", points: ["The total competition fee is ₹1,198: ₹399 pre-booking and ₹799 balance.", "The guardian submits payment references through the guardian account.", "A submitted UPI reference is not proof of verification. Wait for the admin verification status.", "The ₹799 balance is payable only after the pre-booking payment is verified and eligibility is approved."] },
    { id: "03", title: "Participant account", points: ["The participant account is created after the required pre-booking verification and registration checks.", "The student signs in separately using their own Registration ID and password.", "Keep the Registration ID safe. Never share passwords or one-time codes with anyone."] },
    { id: "04", title: "Batch & exam access", points: ["Batch allocation is handled after the required registration checks; follow the batch shown in the participant account.", "The competition date is 14 February 2027. All published session times use Indian Standard Time (IST).", "Only approved participants can access an exam attempt. The competition server controls exam opening and submission deadlines.", "Do not refresh repeatedly or close the exam during a network interruption. Reconnect and allow the saved-response recovery process to complete."] },
    { id: "05", title: "Fair play & results", points: ["Complete the exam independently and follow the official instructions shown in the exam room.", "Do not copy, distribute or publish exam questions, answer keys or private competition materials.", "A successful submission is not an immediate result. Scores and results are subject to official moderation and approval."] },
    { id: "06", title: "Device & connection", points: ["Use a supported, updated browser and a stable internet connection.", "Keep your device charged and avoid switching browsers or devices during an active attempt.", "If a technical issue occurs, note the message displayed and contact the competition team through the official VATTAMS website. Never send your password."] }
  ];
  return <div className="panel help-page">
    <header className="help-hero">
      <p className="eyebrow">{t("helpEyebrow")}</p>
      <h1>{t("helpTitle")}</h1>
      <p>{t("helpIntro")}</p>
      <div className="help-hero-meta"><span>R2 CHAMPIONSHIP</span><span>14 FEBRUARY 2027</span><span>IST · INDIA</span></div>
    </header>
    <section className="help-guide" aria-label="Participant guide">
      {sections.map(section => <article className="help-guide-card" key={section.id}>
        <span className="help-guide-number">{section.id}</span>
        <div><h2>{section.title}</h2><ul>{section.points.map(point => <li key={point}>{point}</li>)}</ul></div>
      </article>)}
    </section>
    <section className="help-important">
      <p className="eyebrow">IMPORTANT · முக்கியம்</p>
      <h2>Protect your account and competition integrity</h2>
      <p>{t("helpPrivacy")}</p>
      <p>Official competition rules and any approved updates published by VATTAMS take priority over general guidance on this page. Age-band boundaries, accessibility arrangements and any additional attempt conditions must be checked in the final official rules before the event.</p>
    </section>
    <section className="help-faq">
      <h2>Quick answers</h2>
      <details><summary>Can a student make the payment?</summary><p>No. The guardian account is used to submit registration payments.</p></details>
      <details><summary>Does submitting a UPI reference confirm my payment?</summary><p>No. The competition admin must verify the payment before the registration moves forward.</p></details>
      <details><summary>When does the participant receive a login?</summary><p>After the required pre-booking payment verification and registration checks are completed.</p></details>
      <details><summary>When will results be available?</summary><p>After the competition submission process, official scoring moderation and approval. No result date is promised on this guide.</p></details>
    </section>
  </div>;
}

export default App;
