/**
 * Every word on the PTPTN January 2027 landing page, in Bahasa Melayu (the
 * default, served at /ptptn) and English (/ptptn/eng).
 */

import { SLOT_MINUTES, type SessionDay } from "@/lib/slots";

export type Lang = "ms" | "en";

export const PAGE_PATH: Record<Lang, string> = { ms: "/ptptn", en: "/ptptn/eng" };

const WEEKDAY: Record<Lang, string[]> = {
  ms: ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
};
const WEEKDAY_SHORT: Record<Lang, string[]> = {
  ms: ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
};
const MONTH: Record<Lang, string[]> = {
  ms: ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
};

export function formatDay(day: SessionDay, lang: Lang) {
  return `${WEEKDAY[lang][day.weekday]}, ${day.day} ${MONTH[lang][day.month]} ${day.year}`;
}

export function weekdayShort(day: SessionDay, lang: Lang) {
  return WEEKDAY_SHORT[lang][day.weekday];
}

export function monthShort(day: SessionDay, lang: Lang) {
  return MONTH[lang][day.month].slice(0, 3);
}

function clock(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")}`;
}

function period(minutes: number, lang: Lang) {
  if (lang === "en") return minutes < 12 * 60 ? "am" : "pm";
  if (minutes < 12 * 60) return "pagi";
  if (minutes < 14 * 60) return "tengah hari";
  return "petang";
}

/** "10:00 – 10:30" — for chips that already sit under a Morning/Afternoon label. */
export function formatClockRange(start: number) {
  return `${clock(start)} – ${clock(start + SLOT_MINUTES)}`;
}

/** "11:30 pagi – 12:00 tengah hari", "2:00 – 2:30 pm" */
export function formatTime(start: number, lang: Lang) {
  const end = start + SLOT_MINUTES;
  const a = period(start, lang);
  const b = period(end, lang);
  return a === b
    ? `${clock(start)} – ${clock(end)} ${b}`
    : `${clock(start)} ${a} – ${clock(end)} ${b}`;
}

export const COPY = {
  ms: {
    langName: "Bahasa Melayu",
    switchTo: "English",

    hero: {
      badge: "Sesi Januari 2027 kini dibuka",
      dates: "4 – 15 Jan",
      titleStart: "Jamin pembiayaan anda untuk ",
      titleHighlight: "sepanjang perjalanan pengajian",
      titleEnd: ".",
      lead:
        "Mohon PTPTN dengan betul pada kali pertama. Dalam sesi 1‑ke‑1 percuma selama 30 minit, pegawai Student Success Team UNITAR membimbing anda mengisi permohonan — skrin demi skrin — sehingga ia selesai dihantar.",
      cta: "Tempah slot percuma saya",
      secondary: "Lihat cara ia berfungsi",
      seatsLimited: (total: number) => `Hanya ${total} slot untuk 10 hari sahaja`,
      seatsTaken: (pct: number) => `${pct}% slot telah ditempah`,
      seatsLeft: (n: number) => `${n} slot berbaki`,
      startsIn: (days: number) =>
        days === 1 ? "Sesi bermula esok" : `Sesi bermula dalam ${days} hari`,
      trust: ["100% percuma", "30 minit", "Dalam talian (Teams)", "Tempah dalam 60 saat"],
      photoAlt: "Tiga pelajar UNITAR tersenyum sambil memegang buku di koridor kampus",
      floatTitle: "Permohonan dihantar",
      floatBody: "Disemak bersama SST · tiada kesilapan"
    },

    stats: [
      { value: "1000+", label: "pelajar telah dibantu" },
      { value: "30 min", label: "satu sesi, satu pegawai" },
      { value: "RM0", label: "kos kepada anda" }
    ],

    problem: {
      eyebrow: "Kenapa perlu sesi ini",
      title: "Satu kesilapan kecil boleh menangguhkan pembiayaan anda",
      body:
        "Borang PTPTN nampak mudah — sehingga anda tersilap satu medan. Permohonan yang ditolak bermakna memohon semula dan lebih lama menunggu pembiayaan anda. Inilah tiga kesilapan yang paling kerap kami lihat:",
      mistakes: [
        {
          title: "Tarikh mula pengajian yang salah",
          detail: "Bulan dan tahun mula pengajian mesti sama seperti dalam surat tawaran anda."
        },
        {
          title: "Nama institusi yang salah",
          detail: "Memilih kampus yang seakan sama, atau entri UNITAR yang salah."
        },
        {
          title: "Surat tawaran yang salah",
          detail: "Memuat naik surat yang lapuk, atau surat bagi program yang berbeza."
        }
      ],
      footnote: "Kami semak kesemuanya bersama anda — sebelum anda tekan “Hantar”."
    },

    compare: {
      title: "Mohon sendiri, atau mohon dengan yakin?",
      aloneTitle: "Mohon sendiri",
      alone: [
        "Meneka maksud setiap medan borang",
        "Tiada siapa semak sebelum anda hantar",
        "Risiko ditolak dan perlu mohon semula",
        "Tidak pasti apa yang berlaku selepas itu"
      ],
      withTitle: "Mohon bersama SST",
      with: [
        "Dibimbing skrin demi skrin, secara langsung",
        "Disemak bersama sebelum anda hantar",
        "Betul pada kali pertama",
        "Tahu bila dan cara menerima tawaran pinjaman"
      ]
    },

    value: {
      eyebrow: "Apa yang anda dapat",
      title: "Semua yang anda perlukan, dalam 30 minit",
      items: [
        {
          title: "Semakan dokumen",
          body: "Kami pastikan semua dokumen anda sedia sebelum kita mula."
        },
        {
          title: "Bimbingan secara langsung",
          body: "Kongsi skrin di Microsoft Teams — kami tunjuk apa yang perlu diisi di setiap medan."
        },
        {
          title: "Semakan akhir sebelum hantar",
          body: "Kami semak semula setiap butiran supaya tiada kesilapan yang terlepas."
        },
        {
          title: "Langkah seterusnya yang jelas",
          body: "Anda akan tahu bila kelulusan dijangka dan cara menerima tawaran pinjaman anda."
        }
      ],
      priceLabel: "Kos kepada anda",
      price: "RM0",
      priceNote: "Percuma untuk semua pelajar UNITAR."
    },

    how: {
      eyebrow: "Cara ia berfungsi",
      title: "3 langkah mudah ke permohonan yang lengkap",
      steps: [
        {
          title: "Tempah slot anda",
          body: "Pilih hari dan masa yang sesuai. Ia mengambil masa kurang daripada satu minit."
        },
        {
          title: "Terima pautan sesi",
          body: "Pasukan SST akan menghubungi anda untuk mengesahkan slot dan berkongsi pautan Microsoft Teams."
        },
        {
          title: "Sertai & hantar",
          body: "Kongsi skrin anda, isi borang bersama kami, dan hantar permohonan anda dengan yakin."
        }
      ],
      photoCaption: "Kongsi skrin anda. Kami bimbing anda secara langsung.",
      photoAlt: "Pelajar menyertai sesi bimbingan dalam talian menggunakan komputer riba"
    },

    schedule: {
      eyebrow: "Jadual",
      title: "Pilih hari anda",
      body: "4 – 15 Januari 2027 · Isnin hingga Jumaat · 10 pagi – 5 petang. Slot setiap 30 minit adalah terhad.",
      week: (n: number) => `Minggu ${n}`,
      left: (n: number) => `${n} slot lagi`,
      full: "Penuh",
      almostFull: "Hampir penuh",
      closed: "Ditutup",
      pick: "Pilih",
      legend: "Ketik hari untuk terus ke tempahan."
    },

    booking: {
      eyebrow: "Tempahan",
      title: "Tempah slot percuma anda",
      body: "Tiga langkah pantas. Tiada bayaran, tiada komitmen.",
      stepOf: (n: number, total: number) => `Langkah ${n} daripada ${total}`,

      slotTitle: "Bila masa yang sesuai untuk anda?",
      dateLabel: "Pilih tarikh",
      timeLabel: "Pilih masa",
      morning: "Pagi",
      afternoon: "Petang",
      left: (n: number) => (n === 1 ? "1 slot terakhir" : `${n} slot`),
      full: "Penuh",
      advanceNote: "Slot perlu ditempah sekurang-kurangnya sehari lebih awal.",
      pickDateFirst: "Pilih tarikh dahulu untuk melihat masa yang ada.",

      bankTitle: "Adakah anda sudah mempunyai akaun Bank Islam?",
      bankBody: "PTPTN menyalurkan pembiayaan melalui akaun Bank Islam.",
      yes: "Ya, sudah ada",
      no: "Belum lagi",
      bankYesNote: "Bagus! Anda sudah selangkah lebih dekat.",
      bankNoTitle: "Tiada masalah — anda masih boleh menempah.",
      bankNoNote:
        "Buka akaun di mana-mana cawangan Bank Islam sebelum sesi anda. Bawa MyKad dan surat tawaran UNITAR anda.",

      detailsTitle: "Hampir siap! Bagaimana kami boleh menghubungi anda?",
      nameLabel: "Nama penuh (seperti dalam MyKad)",
      namePlaceholder: "Contoh: Nur Farzana binti Abdul Azizan",
      phoneLabel: "Nombor telefon bimbit",
      phonePlaceholder: "Contoh: 012 345 6789",
      privacy: "Kami hanya menggunakan butiran ini untuk menghubungi anda tentang sesi ini.",

      yourSlot: "Slot anda",
      change: "Tukar",
      next: "Seterusnya",
      back: "Kembali",
      submit: "Sahkan slot percuma saya",
      submitting: "Menempah slot anda…",

      errSlot: "Sila pilih tarikh dan masa.",
      errBank: "Sila pilih Ya atau Belum.",
      errName: "Sila masukkan nama penuh anda.",
      errPhone: "Sila masukkan nombor telefon Malaysia yang sah (cth. 0123456789).",
      errFull: "Alamak, slot itu baru sahaja penuh. Sila pilih masa lain.",
      errGeneric: "Maaf, tempahan tidak dapat dihantar. Sila cuba lagi.",

      allFullTitle: "Semua slot Januari telah penuh",
      allFullBody: "Terima kasih atas sambutan luar biasa! Hubungi kami di sst@unitar.my untuk bantuan."
    },

    success: {
      title: "Slot anda sudah ditempah!",
      greeting: (name: string) => `Tahniah, ${name}! Anda selangkah lagi untuk menjamin pembiayaan pengajian anda.`,
      when: "Tarikh & masa",
      where: "Lokasi",
      whereValue: "Dalam talian · Microsoft Teams",
      contact: (phone: string) =>
        `Pasukan SST akan menghubungi anda di ${phone} untuk mengesahkan tempahan dan berkongsi pautan Microsoft Teams.`,
      google: "Tambah ke Google Calendar",
      ics: "Simpan ke kalendar (.ics)",
      share: "Ajak rakan melalui WhatsApp",
      shareText: (url: string) =>
        `Saya baru tempah sesi bimbingan PTPTN 1‑ke‑1 PERCUMA dengan UNITAR. Slot terhad (4–15 Jan 2027) — tempah slot anda di sini: ${url}`,
      prepTitle: "Sediakan ini sebelum sesi anda",
      prep: [
        "MyKad anda",
        "Surat tawaran UNITAR (PDF)",
        "Akaun Bank Islam",
        "Akaun SSPN Prime",
        "MyDigital ID yang telah diaktifkan",
        "Komputer riba dengan Microsoft Teams"
      ],
      reschedule: "Perlu menukar slot? E-mel sst@unitar.my sekurang-kurangnya 24 jam sebelum sesi anda.",
      another: "Tempah untuk orang lain",
      calTitle: "Sesi Bimbingan PTPTN 1‑ke‑1 (UNITAR)",
      calDetails:
        "Sesi bimbingan permohonan PTPTN 1‑ke‑1 bersama Student Success Team UNITAR melalui Microsoft Teams. Pautan Teams akan dikongsi oleh pasukan SST. Sediakan: MyKad, surat tawaran UNITAR, akaun Bank Islam, akaun SSPN Prime, MyDigital ID."
    },

    faq: {
      eyebrow: "Soalan lazim",
      title: "Masih tertanya-tanya?",
      items: [
        {
          q: "Adakah sesi ini benar-benar percuma?",
          a: "Ya, 100% percuma untuk pelajar UNITAR. Tiada caj tersembunyi."
        },
        {
          q: "Saya belum ada akaun Bank Islam. Boleh saya tempah?",
          a: "Boleh. Tempah slot anda sekarang, kemudian buka akaun di mana-mana cawangan Bank Islam sebelum sesi anda — bawa MyKad dan surat tawaran UNITAR. PTPTN menyalurkan pembiayaan melalui akaun Bank Islam, jadi lebih awal lebih baik."
        },
        {
          q: "Perlukah saya datang ke kampus?",
          a: "Tidak. Sesi dijalankan sepenuhnya dalam talian melalui Microsoft Teams. Anda cuma perlukan komputer riba dan sambungan internet yang stabil."
        },
        {
          q: "Apa yang perlu saya sediakan?",
          a: "MyKad, surat tawaran UNITAR (PDF), akaun Bank Islam, akaun SSPN Prime, MyDigital ID yang telah diaktifkan, dan komputer riba dengan Microsoft Teams. Senarai ini juga dipaparkan sebaik sahaja anda menempah."
        },
        {
          q: "Kenapa tidak isi borang sendiri sahaja?",
          a: "Anda boleh — tetapi kesilapan kecil seperti tarikh mula pengajian atau nama institusi yang salah boleh menyebabkan permohonan ditolak. 30 minit bersama kami jauh lebih cepat daripada memohon semula."
        },
        {
          q: "Bagaimana jika saya perlu menukar slot?",
          a: "E-mel kami di sst@unitar.my sekurang-kurangnya 24 jam sebelum slot anda dan kami akan bantu menetapkan semula."
        }
      ]
    },

    final: {
      title: "Jangan biarkan satu borang menghalang impian anda.",
      body: "Slot Januari terhad. Tempah sekarang — ia percuma dan mengambil masa kurang daripada satu minit.",
      cta: "Tempah slot percuma saya"
    },

    sticky: {
      text: "Sesi PTPTN 1‑ke‑1 percuma · 4–15 Jan",
      cta: "Tempah"
    },

    footer: {
      before: "Satu inisiatif oleh Student Success Team @ UNITAR International University. Sebarang pertanyaan, hubungi kami di ",
      after: "."
    }
  },

  en: {
    langName: "English",
    switchTo: "Bahasa Melayu",

    hero: {
      badge: "January 2027 sessions now open",
      dates: "4 – 15 Jan",
      titleStart: "Secure your funding for the ",
      titleHighlight: "rest of your education journey",
      titleEnd: ".",
      lead:
        "Get your PTPTN application right the first time. In a free 30-minute 1‑to‑1 session, a UNITAR Student Success officer walks you through the application — screen by screen — until it's submitted.",
      cta: "Book my free slot",
      secondary: "See how it works",
      seatsLimited: (total: number) => `Only ${total} slots across 10 days`,
      seatsTaken: (pct: number) => `${pct}% of slots already booked`,
      seatsLeft: (n: number) => `${n} slots left`,
      startsIn: (days: number) =>
        days === 1 ? "Sessions start tomorrow" : `Sessions start in ${days} days`,
      trust: ["100% free", "30 minutes", "Online (Teams)", "Book in 60 seconds"],
      photoAlt: "Three smiling UNITAR students holding books in a campus corridor",
      floatTitle: "Application submitted",
      floatBody: "Checked with SST · zero mistakes"
    },

    stats: [
      { value: "1000+", label: "students helped" },
      { value: "30 min", label: "one session, one officer" },
      { value: "RM0", label: "cost to you" }
    ],

    problem: {
      eyebrow: "Why this session",
      title: "One small mistake can hold up your funding",
      body:
        "The PTPTN form looks simple — until one field goes wrong. A rejected application means applying again and waiting longer for your funding. These are the three mistakes we see most often:",
      mistakes: [
        {
          title: "Wrong study start date",
          detail: "The month and year you start must match your offer letter exactly."
        },
        {
          title: "Wrong institution name",
          detail: "Picking a similar-sounding campus, or the wrong UNITAR entry."
        },
        {
          title: "Wrong offer letter",
          detail: "Uploading an outdated letter, or one for a different programme."
        }
      ],
      footnote: "We check every one of these with you — before you press “Submit”."
    },

    compare: {
      title: "Apply alone, or apply with confidence?",
      aloneTitle: "Applying alone",
      alone: [
        "Guessing what each field means",
        "No one checks it before you submit",
        "Risk of rejection and re-applying",
        "Unsure what happens next"
      ],
      withTitle: "Applying with SST",
      with: [
        "Guided screen by screen, live",
        "Checked together before you submit",
        "Right the first time",
        "Know when and how to accept your loan offer"
      ]
    },

    value: {
      eyebrow: "What you get",
      title: "Everything you need, in 30 minutes",
      items: [
        {
          title: "Document check",
          body: "We make sure everything you need is ready before we start."
        },
        {
          title: "Live, guided walkthrough",
          body: "Share your screen on Microsoft Teams — we show you exactly what goes in every field."
        },
        {
          title: "Final check before you submit",
          body: "We review every detail together so nothing slips through."
        },
        {
          title: "Clear next steps",
          body: "You'll know when to expect approval and how to accept your loan offer."
        }
      ],
      priceLabel: "Cost to you",
      price: "RM0",
      priceNote: "Free for every UNITAR student."
    },

    how: {
      eyebrow: "How it works",
      title: "3 simple steps to a complete application",
      steps: [
        {
          title: "Book your slot",
          body: "Pick a day and time that suits you. It takes less than a minute."
        },
        {
          title: "Get your session link",
          body: "The SST team will contact you to confirm your slot and share the Microsoft Teams link."
        },
        {
          title: "Join & submit",
          body: "Share your screen, fill in the form with us, and submit with confidence."
        }
      ],
      photoCaption: "Share your screen. We guide you live.",
      photoAlt: "A student joining an online guidance session on a laptop"
    },

    schedule: {
      eyebrow: "Schedule",
      title: "Pick your day",
      body: "4 – 15 January 2027 · Monday to Friday · 10 am – 5 pm. Every 30-minute slot has limited seats.",
      week: (n: number) => `Week ${n}`,
      left: (n: number) => `${n} slots left`,
      full: "Full",
      almostFull: "Almost full",
      closed: "Closed",
      pick: "Pick",
      legend: "Tap a day to jump straight to booking."
    },

    booking: {
      eyebrow: "Booking",
      title: "Book your free slot",
      body: "Three quick steps. No payment, no commitment.",
      stepOf: (n: number, total: number) => `Step ${n} of ${total}`,

      slotTitle: "When works best for you?",
      dateLabel: "Pick a date",
      timeLabel: "Pick a time",
      morning: "Morning",
      afternoon: "Afternoon",
      left: (n: number) => (n === 1 ? "Last seat" : `${n} seats`),
      full: "Full",
      advanceNote: "Slots must be booked at least one day in advance.",
      pickDateFirst: "Pick a date first to see available times.",

      bankTitle: "Do you already have a Bank Islam account?",
      bankBody: "PTPTN pays out funding through a Bank Islam account.",
      yes: "Yes, I do",
      no: "Not yet",
      bankYesNote: "Great — you're already one step closer.",
      bankNoTitle: "No problem — you can still book.",
      bankNoNote:
        "Open an account at any Bank Islam branch before your session. Bring your MyKad and your UNITAR offer letter.",

      detailsTitle: "Almost done! How can we reach you?",
      nameLabel: "Full name (as in MyKad)",
      namePlaceholder: "e.g. Nur Farzana binti Abdul Azizan",
      phoneLabel: "Mobile number",
      phonePlaceholder: "e.g. 012 345 6789",
      privacy: "We only use these details to contact you about this session.",

      yourSlot: "Your slot",
      change: "Change",
      next: "Next",
      back: "Back",
      submit: "Confirm my free slot",
      submitting: "Booking your slot…",

      errSlot: "Please pick a date and a time.",
      errBank: "Please choose Yes or Not yet.",
      errName: "Please enter your full name.",
      errPhone: "Please enter a valid Malaysian phone number (e.g. 0123456789).",
      errFull: "Oh no, that slot just filled up. Please pick another time.",
      errGeneric: "Sorry, we couldn't send your booking. Please try again.",

      allFullTitle: "All January slots are taken",
      allFullBody: "Thank you for the amazing response! Email sst@unitar.my and we'll help you out."
    },

    success: {
      title: "Your slot is booked!",
      greeting: (name: string) => `Congratulations, ${name}! You're one step away from securing your study funding.`,
      when: "Date & time",
      where: "Where",
      whereValue: "Online · Microsoft Teams",
      contact: (phone: string) =>
        `The SST team will contact you at ${phone} to confirm your booking and share the Microsoft Teams link.`,
      google: "Add to Google Calendar",
      ics: "Save to calendar (.ics)",
      share: "Invite a friend on WhatsApp",
      shareText: (url: string) =>
        `I just booked a FREE 1‑to‑1 PTPTN application session with UNITAR. Limited slots (4–15 Jan 2027) — book yours here: ${url}`,
      prepTitle: "Have these ready before your session",
      prep: [
        "Your MyKad",
        "UNITAR offer letter (PDF)",
        "Bank Islam account",
        "SSPN Prime account",
        "Activated MyDigital ID",
        "A laptop with Microsoft Teams"
      ],
      reschedule: "Need to change your slot? Email sst@unitar.my at least 24 hours before your session.",
      another: "Book for someone else",
      calTitle: "PTPTN 1‑to‑1 Application Session (UNITAR)",
      calDetails:
        "1‑to‑1 PTPTN application session with the UNITAR Student Success Team on Microsoft Teams. The SST team will share the Teams link. Have ready: MyKad, UNITAR offer letter, Bank Islam account, SSPN Prime account, MyDigital ID."
    },

    faq: {
      eyebrow: "FAQ",
      title: "Still wondering?",
      items: [
        {
          q: "Is the session really free?",
          a: "Yes — 100% free for UNITAR students. No hidden charges."
        },
        {
          q: "I don't have a Bank Islam account yet. Can I still book?",
          a: "Yes. Book your slot now, then open an account at any Bank Islam branch before your session — bring your MyKad and UNITAR offer letter. PTPTN pays out through a Bank Islam account, so the sooner the better."
        },
        {
          q: "Do I need to come to campus?",
          a: "No. The session runs fully online on Microsoft Teams. All you need is a laptop and a stable internet connection."
        },
        {
          q: "What should I prepare?",
          a: "Your MyKad, UNITAR offer letter (PDF), Bank Islam account, SSPN Prime account, an activated MyDigital ID, and a laptop with Microsoft Teams. We show this list again as soon as you book."
        },
        {
          q: "Why not just fill in the form myself?",
          a: "You can — but small mistakes like a wrong study start date or institution name can get an application rejected. 30 minutes with us is much faster than applying twice."
        },
        {
          q: "What if I need to change my slot?",
          a: "Email us at sst@unitar.my at least 24 hours before your slot and we'll help you reschedule."
        }
      ]
    },

    final: {
      title: "Don't let one form stand between you and your degree.",
      body: "January slots are limited. Book now — it's free and takes less than a minute.",
      cta: "Book my free slot"
    },

    sticky: {
      text: "Free 1‑to‑1 PTPTN session · 4–15 Jan",
      cta: "Book"
    },

    footer: {
      before: "An initiative by the Student Success Team @ UNITAR International University. For any enquiries, contact us at ",
      after: "."
    }
  }
} as const;

export type Copy = (typeof COPY)[Lang];
