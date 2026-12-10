// Per-design copy and customization fields. A backend variant is matched to a design by its attribute values.
window.DESIGNS = {
    marriage: {
        match: ["বিবাহ", "বিয়ে", "marriage", "wedding"],
        title: "বিবাহ স্বরণিকা",
        desc: "বিয়ে বা বিবাহ বার্ষিকীর জন্য সেরা উপহার। নাম, তারিখ ও বার্তা দিয়ে কাস্টমাইজ করুন।",
        image: "https://images.pexels.com/photos/167707/pexels-photo-167707.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
        thumb: "https://images.pexels.com/photos/167707/pexels-photo-167707.jpeg?auto=compress&cs=tinysrgb&h=150&w=150",
        fields: [
            { key: "groomName", label: "বরের নাম", required: true, half: true },
            { key: "brideName", label: "কনের নাম", required: true, half: true },
            { key: "marriageDate", label: "বিয়ের তারিখ", required: true, placeholder: "DD-MM-YYYY / বাংলা" },
            { key: "marriageNote", label: "বার্তা / বাণী (ঐচ্ছিক)", type: "textarea", placeholder: "ছোট কোনো বার্তা যা খোদাই করা হবে..." }
        ]
    },
    birth: {
        match: ["জন্ম", "birth", "baby"],
        title: "জন্ম স্বরণিকা",
        desc: "শিশুর আগমনের আনন্দকে ধরে রাখুন। নাম, জন্মতারিখ ও দোয়ার বাণীতে সাজানো।",
        image: "https://images.pexels.com/photos/3859986/pexels-photo-3859986.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
        thumb: "https://images.pexels.com/photos/3859986/pexels-photo-3859986.jpeg?auto=compress&cs=tinysrgb&h=150&w=150",
        fields: [
            { key: "babyName", label: "শিশুর নাম", required: true, half: true },
            { key: "babyDOB", label: "জন্ম তারিখ", required: true, half: true, placeholder: "DD-MM-YYYY" },
            { key: "fatherName", label: "পিতার নাম", half: true },
            { key: "motherName", label: "মাতার নাম", half: true },
            { key: "birthNote", label: "দোয়া / বার্তা (ঐচ্ছিক)", type: "textarea", placeholder: "শিশুর জন্য বিশেষ দোয়া..." }
        ]
    },
    remembrance: {
        match: ["মৃত্যু", "স্মৃতি", "remembrance", "memorial", "death"],
        title: "স্মৃতি ফলক",
        desc: "প্রিয়জনের স্মৃতি এবং শ্রদ্ধা ভালোবাসার সাথে সংরক্ষণ করুন।",
        image: "https://images.pexels.com/photos/1068523/pexels-photo-1068523.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
        thumb: "https://images.pexels.com/photos/1068523/pexels-photo-1068523.jpeg?auto=compress&cs=tinysrgb&h=150&w=150",
        fields: [
            { key: "deceasedName", label: "মৃত ব্যক্তির নাম", required: true },
            { key: "deceasedDate", label: "মৃত্যুর তারিখ", half: true, placeholder: "DD-MM-YYYY" },
            { key: "parentName", label: "পিতা/মাতার নাম", half: true },
            { key: "deceasedNote", label: "স্মরণীয় কথা / দোয়া", type: "textarea" }
        ]
    }
};

window.DISTRICTS = [
    ["Barguna", "বরগুনা"], ["Barishal", "বরিশাল"], ["Bhola", "ভোলা"], ["Jhalokati", "ঝালকাঠী"], ["Patuakhali", "পটুয়াখালী"],
    ["Pirojpur", "পিরোজপুর"], ["Bandarban", "বান্দরবান"], ["Brahmanbaria", "ব্রাহ্মণবাড়িয়া"], ["Chandpur", "চাঁদপুর"],
    ["Chattogram", "চট্টগ্রাম"], ["Cox's Bazar", "কক্স বাজার"], ["Cumilla", "কুমিল্লা"], ["Feni", "ফেনী"],
    ["Khagrachari", "খাগড়াছড়ি"], ["Lakshmipur", "লক্ষ্মীপুর"], ["Noakhali", "নোয়াখালী"], ["Rangamati", "রাঙ্গামাটি"],
    ["Dhaka", "ঢাকা"], ["Faridpur", "ফরিদপুর"], ["Gazipur", "গাজীপুর"], ["Gopalganj", "গোপালগঞ্জ"], ["Kishoreganj", "কিশোরগঞ্জ"],
    ["Madaripur", "মাদারীপুর"], ["Manikganj", "মানিকগঞ্জ"], ["Munshiganj", "মুন্সিগঞ্জ"], ["Narayanganj", "নারায়ণগঞ্জ"],
    ["Narsingdi", "নরসিংদী"], ["Rajbari", "রাজবাড়ী"], ["Shariatpur", "শরিয়তপুর"], ["Tangail", "টাঙ্গাইল"],
    ["Bagerhat", "বাগেরহাট"], ["Chuadanga", "চুয়াডাঙ্গা"], ["Jashore", "যশোর"], ["Jhenaidah", "ঝিনাইদহ"], ["Khulna", "খুলনা"],
    ["Kushtia", "কুষ্টিয়া"], ["Magura", "মাগুরা"], ["Meherpur", "মেহেরপুর"], ["Narail", "নড়াইল"], ["Satkhira", "সাতক্ষীরা"],
    ["Jamalpur", "জামালপুর"], ["Mymensingh", "ময়মনসিংহ"], ["Netrokona", "নেত্রকোনা"], ["Sherpur", "শেরপুর"],
    ["Bogura", "বগুড়া"], ["Joypurhat", "জয়পুরহাট"], ["Naogaon", "নওগাঁ"], ["Natore", "নাটোর"],
    ["Chapai Nawabganj", "চাঁপাইনবাবগঞ্জ"], ["Pabna", "পাবনা"], ["Rajshahi", "রাজশাহী"], ["Sirajganj", "সিরাজগঞ্জ"],
    ["Dinajpur", "দিনাজপুর"], ["Gaibandha", "গাইবান্ধা"], ["Kurigram", "কুড়িগ্রাম"], ["Lalmonirhat", "লালমনিরহাট"],
    ["Nilphamari", "নিলফামারী"], ["Panchagarh", "পঞ্চগড়"], ["Rangpur", "রংপুর"], ["Thakurgaon", "ঠাকুরগাঁও"],
    ["Habiganj", "হবিগঞ্জ"], ["Moulvibazar", "মৌলভীবাজার"], ["Sunamganj", "সুনামগঞ্জ"], ["Sylhet", "সিলেট"]
];
