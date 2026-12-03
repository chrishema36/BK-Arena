import type { SupportedLocale } from '@bk-arena/shared';
import { useArenaStore } from '../stores/useArenaStore';

export interface TranslationBundle {
  nav: {
    home: string;
    events: string;
    explore: string;
    experiences: string;
    about: string;
    contact: string;
    myTickets: string;
    buyTickets: string;
    basket: string;
    admin: string;
    nextDemoEvent: string;
  };
  hero: {
    positioning: string;
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    seatMapCta: string;
    scrollPrompt: string;
  };
  home: {
    statLargeLabel: string;
    statLargeSub: string;
    statMediumLabel: string;
    statMediumSub: string;
    statFloorLabel: string;
    statFloorSub: string;
    statFootprintLabel: string;
    statFootprintSub: string;
    smartTicketingTag: string;
    upcomingTitle: string;
    viewAllEvents: string;
    demoEventBadge: string;
    fromLabel: string;
    detailsBtn: string;
    buyTicketsBtn: string;
    archTag: string;
    spacesTitle: string;
    spacesDesc: string;
    launchExplorer: string;
    imigongoTag: string;
    imigongoTitle: string;
    imigongoDesc: string;
    bowlConfigsTag: string;
    bowlConfigsTitle: string;
  };
  explore: {
    arenaMode: string;
    modes: Record<'BASKETBALL' | 'VOLLEYBALL' | 'CONCERT' | 'CONFERENCE' | 'EXHIBITION', string>;
    pausePlay: string;
    playSequence: string;
    resetView: string;
    facilitiesHeading: string;
    dragHint: string;
    chooseSeatsFor: string;
    walkInside: string;
    overviewView: string;
  };
  events: {
    kicker: string;
    title: string;
    subtitle: string;
    gridBtn: string;
    calendarBtn: string;
    featuredBadge: string;
    searchPlaceholder: string;
    allCategories: string;
    noEventsTitle: string;
    noEventsDesc: string;
    seatsOpen: string;
    startingFrom: string;
    backToEvents: string;
    select3dSeats: string;
    dateLabel: string;
    doorsStartLabel: string;
    configOverview: string;
    ticketCategoriesTitle: string;
    interactiveSeatsAvail: string;
    openSeatMap: string;
  };
  ticketing: {
    eventDetails: string;
    allSections: string;
    backToSection: string;
    resetCamera: string;
    view2d: string;
    view3d: string;
    stepSection: string;
    stepSeat: string;
    stepCheckout: string;
    pickSection: string;
    pickSectionSub: string;
    ticketsCount: string;
    maxPrice: string;
    seatingArea: string;
    accessibleOnly: string;
    bestAvailable: string;
    findingSeats: string;
    movePointer: string;
    ticketType: string;
    ticketPrice: string;
    addToBasket: string;
    inBasketView: string;
    holdingSeat: string;
    pickAnother: string;
    available: string;
    selected: string;
    reserved: string;
    sold: string;
    accessible: string;
    provisionalNote: string;
    areaAny: string;
    areaLower: string;
    areaUpper: string;
    areaVip: string;
    areaCourtside: string;
    areaFloor: string;
  };
  basket: {
    title: string;
    holdActive: string;
    emptyTitle: string;
    emptySub: string;
    openMap: string;
    remove: string;
    totalLabel: string;
    checkout: string;
    returnMap: string;
  };
  checkout: {
    returnMap: string;
    demoBannerTitle: string;
    demoBannerBody: string;
    formTitle: string;
    fullName: string;
    email: string;
    phone: string;
    country: string;
    promoCode: string;
    paymentAdapter: string;
    completeOrder: string;
    simulating: string;
    orderSummary: string;
    emptySummary: string;
    totalRwf: string;
    confirmedTitle: string;
    emailPlaceholderLog: string;
    openWallet: string;
    browseMore: string;
  };
  tickets: {
    kicker: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    findBtn: string;
    searching: string;
    verifyTitle: string;
    verifyDesc: string;
    verifyBtn: string;
    checking: string;
    printPdf: string;
    dbVerified: string;
  };
  info: {
    expKicker: string;
    expTitle: string;
    expSub: string;
    tour3d: string;
    inspect3d: string;
    aboutKicker: string;
    aboutTitle: string;
    contactKicker: string;
    inquiryTitle: string;
    sendInquiry: string;
    inquiryDone: string;
    addressLabel: string;
    phoneLabel: string;
    emailLabel: string;
  };
  admin: {
    portalTitle: string;
    portalSub: string;
    signIn: string;
    demoCreds: string;
    opsTitle: string;
    refresh: string;
    signOut: string;
    roleScopePrefix: string;
    tabs: {
      overview: string;
      events: string;
      tickets: string;
      gate: string;
      seating: string;
      sponsors: string;
      promotions: string;
      content: string;
      staff: string;
      analytics: string;
    };
  };
  footer: {
    tagline: string;
    operatedBy: string;
    partnerWith: string;
    quickLinks: string;
    visitHeading: string;
    demoNotice: string;
  };
  chat: {
    greeting: string;
    whereToSit: string;
    whichSide: string;
    sectionsFound: string;  // use with .replace('{n}', count)
    noSections: string;
    changeTier: string;
    changeSide: string;
    anyySide: string;
    anyySideHint: string;
    seatsOpen: string;
    from: string;
    findBest: string;
    findBestSub: string;
    tickets: string;
    maxPrice: string;
    niceChoice: string;
    tapToZoom: string;
    online: string;
    seatAssistant: string;
    browse: string;
    pickSeat: string;
    back: string;
    inBasket: string;
    holding: string;
    add: string;
    sections: string;
    seatStatus: { available: string; sold: string; reserved: string; blocked: string };
    checkoutTitle: string;
    checkoutMsg: string;
    checkoutCta: string;
    checkoutDone: string;
  };
  spaces: Record<string, { name: string; tagline: string; description: string }>;
}

const EN_BUNDLE: TranslationBundle = {
  nav: {
    home: 'Home',
    events: 'Events',
    explore: 'Explore Arena',
    experiences: 'Experiences',
    about: 'About',
    contact: 'Contact',
    myTickets: 'My Tickets',
    buyTickets: 'Buy Tickets',
    basket: 'Basket',
    admin: 'Admin',
    nextDemoEvent: 'Next Demo Event',
  },
  hero: {
    positioning: "KIGALI, RWANDA · AFRICA'S EVENTS HUB",
    headline: 'MORE THAN A VENUE.\nAN EXPERIENCE.',
    subheadline:
      'Discover unforgettable sports, entertainment and cultural experiences at BK Arena, Kigali.',
    primaryCta: 'EXPLORE THE ARENA',
    secondaryCta: 'DISCOVER EVENTS',
    seatMapCta: '3D Seat Map',
    scrollPrompt: 'SCROLL OR EXPLORE IN 3D',
  },
  home: {
    statLargeLabel: 'Large Bowl Capacity',
    statLargeSub: 'Upper & Lower Tiers',
    statMediumLabel: 'Medium Bowl Mode',
    statMediumSub: 'Lower Bowl Seating',
    statFloorLabel: 'Arena Floor Area',
    statFloorSub: 'Sports, Concerts & Expos',
    statFootprintLabel: 'Architectural Footprint',
    statFootprintSub: 'Imigongo Steel Crown',
    smartTicketingTag: 'Smart Ticketing & Live 3D Seat Maps',
    upcomingTitle: 'Upcoming Demonstration Events',
    viewAllEvents: 'View All Events & Calendar',
    demoEventBadge: 'DEMO EVENT',
    fromLabel: 'From',
    detailsBtn: 'Details',
    buyTicketsBtn: 'Buy Tickets',
    archTag: 'Architectural Spaces',
    spacesTitle: 'Explore 9 Signature Venue Spaces in 3D',
    spacesDesc:
      "Designed by Yazgan Design Architecture with a laser-cut Rwandan Imigongo shell, BK Arena transitions seamlessly between basketball, volleyball, concerts, conferences, and exhibitions.",
    launchExplorer: 'Launch 3D Arena Explorer',
    imigongoTag: 'Imigongo Architectural Heritage',
    imigongoTitle: 'A Glowing Beacon Over Kigali',
    imigongoDesc:
      'Inspired by traditional Rwandan Imigongo geometric spirals, zigzags, and concentric diamonds, the perforated bronze crown casts rhythmic light by day and illuminates the Kigali skyline by night.',
    bowlConfigsTag: 'Modular Bowl Configurations',
    bowlConfigsTitle: 'Engineered for Every Scale',
  },
  explore: {
    arenaMode: 'Arena Mode',
    modes: {
      BASKETBALL: 'Basketball',
      VOLLEYBALL: 'Volleyball',
      CONCERT: 'Concerts',
      CONFERENCE: 'Conferences',
      EXHIBITION: 'Exhibitions',
    },
    pausePlay: 'Pause Play',
    playSequence: 'Play Sequence',
    resetView: 'Reset View',
    facilitiesHeading: 'BK Arena Facilities',
    dragHint: 'Drag 3D · Scroll Zoom',
    chooseSeatsFor: 'Choose Seats',
    walkInside: 'Inspect Space',
    overviewView: 'Full Bowl',
  },
  events: {
    kicker: 'BK Arena · Kigali Events Calendar',
    title: 'Discover Upcoming Events',
    subtitle:
      "Events below are clearly labelled demonstration fixtures configured across BK Arena's basketball, volleyball, concert, conference, and exhibition 3D bowl layouts.",
    gridBtn: 'Grid',
    calendarBtn: 'Calendar View',
    featuredBadge: 'Featured Demonstration Event',
    searchPlaceholder: 'Search basketball, concerts, summits, exhibitions...',
    allCategories: 'All Categories',
    noEventsTitle: 'No matching events found',
    noEventsDesc: 'Try clearing the search query or switching event categories.',
    seatsOpen: 'seats open',
    startingFrom: 'Starting From',
    backToEvents: 'Back to Events',
    select3dSeats: 'Select 3D Seats',
    dateLabel: 'Date',
    doorsStartLabel: 'Doors & Start',
    configOverview: 'Event & Arena Configuration Overview',
    ticketCategoriesTitle: 'Configured Ticket Categories',
    interactiveSeatsAvail: 'interactive seats available',
    openSeatMap: 'Open Interactive 3D Seat Map',
  },
  ticketing: {
    eventDetails: 'Event Details',
    allSections: 'All Sections',
    backToSection: 'Back to Section',
    resetCamera: 'Reset Camera',
    view2d: '2D Map',
    view3d: '3D View',
    stepSection: '1. Section',
    stepSeat: '2. Seat',
    stepCheckout: '3. Checkout',
    pickSection: 'Pick a section',
    pickSectionSub: 'Click any section or sculpted chair in 3D, or use Best Available.',
    ticketsCount: 'Tickets',
    maxPrice: 'Max price per seat',
    seatingArea: 'Seating Area',
    accessibleOnly: 'Accessible seating only',
    bestAvailable: 'Best Available',
    findingSeats: 'Finding Seats...',
    movePointer: 'Move Pointer to Look Around from Your Seat',
    ticketType: 'Ticket Type',
    ticketPrice: 'Ticket Price',
    addToBasket: 'Add to Basket',
    inBasketView: 'In Basket — View',
    holdingSeat: 'Holding Seat...',
    pickAnother: 'Pick another seat',
    available: 'Available',
    selected: 'Selected',
    reserved: 'Reserved',
    sold: 'Sold',
    accessible: 'Accessible',
    provisionalNote:
      'Provisional configurable geometry (101–122, 201–222, VIP A1–H1) · RWF',
    areaAny: 'Any',
    areaLower: 'Lower Bowl',
    areaUpper: 'Upper Bowl',
    areaVip: 'VIP',
    areaCourtside: 'Courtside',
    areaFloor: 'Floor',
  },
  basket: {
    title: 'Your Ticket Basket',
    holdActive: 'Server Seat Hold Active',
    emptyTitle: 'Your basket is empty',
    emptySub: 'Select sculpted chairs on the 3D BK Arena map to place a 10-minute server hold.',
    openMap: 'Open 3D Seat Map',
    remove: 'Remove',
    totalLabel: 'Total',
    checkout: 'Continue to Checkout',
    returnMap: 'Return to Seat Map',
  },
  checkout: {
    returnMap: 'Return to Seat Map',
    demoBannerTitle: 'Simulated Demo Payment Environment',
    demoBannerBody:
      'Uses simulated Rwandan Mobile Money & Card integration adapters. No real monetary charge is executed; bookings & signed QR passes persist in PostgreSQL.',
    formTitle: 'Attendee & Payment Details',
    fullName: 'Full Name *',
    email: 'Email Address *',
    phone: 'Phone Number (+250 or Intl) *',
    country: 'Country *',
    promoCode: 'Promotion Code (Optional — try KIGALI10)',
    paymentAdapter: 'Payment Adapter (Demo Mode Only)',
    completeOrder: 'Complete Demo Order',
    simulating: 'Simulating Payment & Issuing QR Tickets...',
    orderSummary: 'Order Summary',
    emptySummary: 'No seats currently held. Return to the seat map to pick seats.',
    totalRwf: 'Total (RWF)',
    confirmedTitle: 'Simulated Payment Confirmed',
    emailPlaceholderLog: 'Email Confirmation Placeholder Logged',
    openWallet: 'Open My Tickets Wallet & QR Verifier',
    browseMore: 'Browse More Events',
  },
  tickets: {
    kicker: 'Digital Passes & Database Verification',
    title: 'My Tickets & QR Verification',
    subtitle:
      'Retrieve mobile & print-ready QR passes using your booking reference (e.g. BKA-DEMO-2027-0001) or purchase email (visitor@kigali.rw).',
    searchPlaceholder: 'Enter Booking Ref (BKA-...) or Email...',
    findBtn: 'Find Tickets',
    searching: 'Searching...',
    verifyTitle: 'Ticket Authenticity Verifier (Database + HMAC Check)',
    verifyDesc: 'Paste a QR payload (BK1:...) or ticket code to validate against PostgreSQL.',
    verifyBtn: 'Verify Ticket',
    checking: 'Checking...',
    printPdf: 'Print / Save PDF',
    dbVerified: 'DB-Verified Pass',
  },
  info: {
    expKicker: 'Hospitality · Spaces · VIP',
    expTitle: 'BK Arena Experiences & Spaces',
    expSub:
      'From private VIP Suites overlooking the court to the 250+ guest CIP Event Space and KG 17 Ave Plaza.',
    tour3d: 'Tour All Spaces in 3D',
    inspect3d: 'Inspect in 3D',
    aboutKicker: 'Inaugurated August 2019 · Kigali, Rwanda',
    aboutTitle: 'About BK Arena',
    contactKicker: 'Get in Touch',
    inquiryTitle: 'Event Hosting, VIP Hospitality & Venue Inquiries',
    sendInquiry: 'Send Venue Inquiry',
    inquiryDone: 'Inquiry Received',
    addressLabel: 'Address',
    phoneLabel: 'Phone',
    emailLabel: 'Email',
  },
  admin: {
    portalTitle: 'BK Arena Administration Portal',
    portalSub: 'Role-protected operations, ticketing, finance, venue & gate console.',
    signIn: 'Sign In to Admin Portal',
    demoCreds: 'Demonstration Staff Credentials (RBAC Test Login)',
    opsTitle: 'BK Arena Command Console',
    refresh: 'Refresh',
    signOut: 'Sign Out',
    roleScopePrefix: 'Active Role Scope',
    tabs: {
      overview: 'Overview',
      events: 'Events',
      tickets: 'Bookings & Tickets',
      gate: 'Gate QR Scanner',
      seating: 'Seating & Bowl',
      sponsors: 'Sponsors & LED',
      promotions: 'Promotions',
      content: 'Content CMS',
      staff: 'Staff & RBAC',
      analytics: 'Analytics & Audit',
    },
  },
  footer: {
    tagline:
      "East Africa's premier 10,000-capacity indoor sports, live concert, conference, and cultural destination in Kigali, Rwanda.",
    operatedBy: 'Operated by QA Venue Solutions Rwanda',
    partnerWith: 'In Partnership with Ministry of Sports Rwanda',
    quickLinks: 'Platform Navigation',
    visitHeading: 'Visit BK Arena',
    demoNotice:
      'Demo Experience · Provisional configurable seating & simulated payment adapters.',
  },
  chat: {
    greeting: 'Hey! Welcome to BK Arena Kigali.',
    whereToSit: 'Where would you like to sit?',
    whichSide: 'Which side of the arena would you prefer?',
    sectionsFound: `Found {n} sections for you. Tap one to zoom in:`,
    noSections: 'No sections match those filters. Try adjusting the price or tier.',
    changeTier: '← Change tier',
    changeSide: '← Change side',
    anyySide: 'Any side',
    anyySideHint: 'Show all sections',
    seatsOpen: 'seats open',
    from: 'from',
    findBest: 'Find the best seats for me',
    findBestSub: 'We pick the ideal seats based on your budget',
    tickets: 'Tickets',
    maxPrice: 'Max price',
    niceChoice: 'Nice choice!',
    tapToZoom: 'Tap a section to zoom in.',
    online: 'Seat assistant · online',
    seatAssistant: 'BK Arena',
    browse: 'Browse',
    pickSeat: 'Pick a seat',
    back: 'Back',
    inBasket: 'In basket',
    holding: 'Holding…',
    add: 'Add',
    sections: 'sections',
    seatStatus: { available: 'Available', sold: 'Sold', reserved: 'Reserved', blocked: 'Unavailable' },
    checkoutTitle: 'You\'re all set!',
    checkoutMsg: 'Your seats are held for 10 minutes. Complete your order before time runs out.',
    checkoutCta: 'Go to checkout',
    checkoutDone: 'Done',
  },
  spaces: {},
};

const RW_BUNDLE: TranslationBundle = {
  nav: {
    home: 'Ahabanza',
    events: 'Ibikorwa',
    explore: 'Reba Sitade',
    experiences: 'Serivisi',
    about: 'Abo Turibo',
    contact: 'Twandikire',
    myTickets: 'Amatike Yanjye',
    buyTickets: 'Gura Itike',
    basket: 'Igikapu',
    admin: 'Ubuyobozi',
    nextDemoEvent: 'Igikorwa Gikurikira (Demo)',
  },
  hero: {
    positioning: 'KIGALI, RWANDA · IHURIRO RY’IBIRORI MURI AFRIKA',
    headline: 'BIRENZE INYUBAKO.\nNI UBURAMBE.',
    subheadline:
      'Menya siporo, ibitaramo n’ibirori by’umuco bitazibagirana muri BK Arena, Kigali.',
    primaryCta: 'TEMBERA MURI ARENA',
    secondaryCta: 'REBA IBIKORWA',
    seatMapCta: 'Ikarita y’Imyanya 3D',
    scrollPrompt: 'MANUKA CYANGWA REBA MU 3D',
  },
  home: {
    statLargeLabel: 'Ubushobozi Bwose (Large Bowl)',
    statLargeSub: 'Igice cyo Hasi n’Icyo Hejuru',
    statMediumLabel: 'Ubushobozi Buringaniye',
    statMediumSub: 'Imyanya yo Hasi Gusa',
    statFloorLabel: 'Ubuso bw’Ikibuga',
    statFloorSub: 'Siporo, Ibitaramo n’Imurika',
    statFootprintLabel: 'Ubuso bw’Inyubako',
    statFootprintSub: 'Igisenge n’Imitako y’Imigongo',
    smartTicketingTag: 'Amatike y’Ikoranabuhanga & 3D',
    upcomingTitle: 'Ibikorwa by’Ikitegererezo Bitegerejwe',
    viewAllEvents: 'Reba Ibikorwa Byose & Kalendari',
    demoEventBadge: 'IKITEGEREREZO',
    fromLabel: 'Guhera kuri',
    detailsBtn: 'Ibisobanuro',
    buyTicketsBtn: 'Gura Itike',
    archTag: 'Ibice by’Inyubako',
    spacesTitle: 'Sura Ibice 9 bya BK Arena mu 3D',
    spacesDesc:
      'Yashushanyijwe na Yazgan Design Architecture ikoresheje imitako nyarwanda y’Imigongo, BK Arena ihinduka byoroshye hagati ya basketball, volleyball, ibitaramo, inama n’imurikagurisha.',
    launchExplorer: 'Fungura 3D Arena Explorer',
    imigongoTag: 'Umurage w’Imigongo mu Myubakire',
    imigongoTitle: 'Ikimenyetso Kirabagirana i Kigali',
    imigongoDesc:
      'Imigongo igize igice cyo hejuru cy’inyubako itanga igicucu cyiza ku manywa kandi ikamurika mu ibara rya zahabu nijoro hejuru y’umujyi wa Kigali.',
    bowlConfigsTag: 'Imiterere Ihindurwa',
    bowlConfigsTitle: 'Yubakiwe Buri Rwego rw’Igikorwa',
  },
  explore: {
    arenaMode: 'Imiterere ya Arena',
    modes: {
      BASKETBALL: 'Basketball',
      VOLLEYBALL: 'Volleyball',
      CONCERT: 'Ibitaramo',
      CONFERENCE: 'Inama',
      EXHIBITION: 'Imurikagurisha',
    },
    pausePlay: 'Hagarika',
    playSequence: 'Erekana Umukino',
    resetView: 'Subira Ahabanza',
    facilitiesHeading: 'Ibice bya BK Arena',
    dragHint: 'Zengurutsa 3D · Zoom',
    chooseSeatsFor: 'Hitamo Imyanya',
    walkInside: 'Sura Igice',
    overviewView: 'Sitade Yose',
  },
  events: {
    kicker: 'BK Arena · Kalendari y’Ibikorwa i Kigali',
    title: 'Menya Ibikorwa Bitegerejwe',
    subtitle:
      'Ibikorwa biri hano ni iby’ikitegererezo byerekana uko imyanya ya 3D ikora muri basketball, volleyball, ibitaramo, inama n’imurika.',
    gridBtn: 'Amakarita',
    calendarBtn: 'Kalendari',
    featuredBadge: 'Igikorwa cy’Ikitegererezo Cyihariye',
    searchPlaceholder: 'Shakisha basketball, ibitaramo, inama, imurika...',
    allCategories: 'Ibyiciro Byose',
    noEventsTitle: 'Nta gikorwa cyabonetse',
    noEventsDesc: 'Gerageza guhindura ijambo ushakisha cyangwa icyiciro.',
    seatsOpen: 'imyanya iraboneka',
    startingFrom: 'Guhera kuri',
    backToEvents: 'Subira ku Bikorwa',
    select3dSeats: 'Hitamo Imyanya muri 3D',
    dateLabel: 'Itariki',
    doorsStartLabel: 'Kwinjira & Gutangira',
    configOverview: 'Imiterere y’Igikorwa & Sitade',
    ticketCategoriesTitle: 'Ibyiciro by’Amatike',
    interactiveSeatsAvail: 'imyanya ishobora guhitwamo',
    openSeatMap: 'Fungura Ikarita y’Imyanya 3D',
  },
  ticketing: {
    eventDetails: 'Ibisobanuro',
    allSections: 'Ibice Byose',
    backToSection: 'Subira ku Gice',
    resetCamera: 'Subiza Kamera',
    view2d: 'Ikarita 2D',
    view3d: 'Reba mu 3D',
    stepSection: '1. Igice',
    stepSeat: '2. Intebe',
    stepCheckout: '3. Kwishyura',
    pickSection: 'Hitamo igice',
    pickSectionSub: 'Kanda ku gice cyangwa ku ntebe mu 3D, cyangwa ukoreshe Best Available.',
    ticketsCount: 'Umubare w’Amatike',
    maxPrice: 'Igiciro Ntarengwa',
    seatingArea: 'Aho Wicara',
    accessibleOnly: 'Imyanya y’abafite ubumuga gusa',
    bestAvailable: 'Hitamo Umwanya Mwiza',
    findingSeats: 'Turashaka Imyanya...',
    movePointer: 'Nyeganyeza Cursor Urebe Ikibuga Wicaye ku Ntebe Yawe',
    ticketType: 'Ubwoko bw’Itike',
    ticketPrice: 'Igiciro cy’Itike',
    addToBasket: 'Shyira mu Gikapu',
    inBasketView: 'Iri mu Gikapu — Reba',
    holdingSeat: 'Turabika Intebe...',
    pickAnother: 'Hitamo Indi Ntebe',
    available: 'Irahari',
    selected: 'Yahiswemo',
    reserved: 'Ibitse',
    sold: 'Yaguzwe',
    accessible: 'Abafite Ubumuga',
    provisionalNote:
      'Imiterere y’agateganyo ihindurwa (101–122, 201–222, VIP A1–H1) · RWF',
    areaAny: 'Byose',
    areaLower: 'Hasi',
    areaUpper: 'Hejuru',
    areaVip: 'VIP',
    areaCourtside: 'Hafi y’Ikibuga',
    areaFloor: 'Ku Kibuga',
  },
  basket: {
    title: 'Igikapu cy’Amatike',
    holdActive: 'Intebe Zibitswe Iminota 10',
    emptyTitle: 'Igikapu kirimo ubusa',
    emptySub: 'Hitamo intebe ku ikarita ya 3D ya BK Arena kugira ngo zibikwe.',
    openMap: 'Fungura Ikarita 3D',
    remove: 'Kura mo',
    totalLabel: 'Igiteranyo',
    checkout: 'Komeza Kwishyura',
    returnMap: 'Subira ku Ikarita',
  },
  checkout: {
    returnMap: 'Subira ku Ikarita y’Imyanya',
    demoBannerTitle: 'Uburyo bw’Ikitegererezo bwo Kwishyura (Demo)',
    demoBannerBody:
      'Bukoresha MTN MoMo, Airtel Money n’Ikarita by’ikitegererezo. Nta mafaranga nyayo akurwaho.',
    formTitle: 'Amakuru y’Ugura & Kwishyura',
    fullName: 'Amazina Yose *',
    email: 'Imeyili *',
    phone: 'Telefoni (+250 cyangwa mpuzamahanga) *',
    country: 'Igihugu *',
    promoCode: 'Kode y’Igabanyirizwa (gerageza KIGALI10)',
    paymentAdapter: 'Uburyo bwo Kwishyura (Demo)',
    completeOrder: 'Emeza Iri Tumiza (Demo)',
    simulating: 'Turatunganya Amatike ya QR...',
    orderSummary: 'Incamake y’Itumiza',
    emptySummary: 'Nta ntebe zibitswe. Subira ku ikarita uhitemo imyanya.',
    totalRwf: 'Igiteranyo (RWF)',
    confirmedTitle: 'Itumiza Ryemejwe (Demo)',
    emailPlaceholderLog: 'Imeyili y’Ikitegererezo Yabitswe',
    openWallet: 'Reba Amatike Yanjye & Igenzura QR',
    browseMore: 'Reba Ibindi Bikorwa',
  },
  tickets: {
    kicker: 'Amatike ya Dijitali & Igenzura mu Bubiko',
    title: 'Amatike Yanjye & Igenzura rya QR',
    subtitle:
      'Shaka amatike ukoresheje nomero y’itumiza (urugero BKA-DEMO-2027-0001) cyangwa imeyili (visitor@kigali.rw).',
    searchPlaceholder: 'Andika BKA-... cyangwa Imeyili...',
    findBtn: 'Shaka Amatike',
    searching: 'Turashaka...',
    verifyTitle: 'Igenzura ry’Ukuri kw’Itike (Database + HMAC)',
    verifyDesc: 'Shyiramo kode ya QR (BK1:...) cyangwa kode y’itike ugenzure mu bubiko.',
    verifyBtn: 'Genzura Itike',
    checking: 'Turagenzura...',
    printPdf: 'Sohora / PDF',
    dbVerified: 'Yemejwe muri DB',
  },
  info: {
    expKicker: 'Kwakira Abashyitsi · Ibice · VIP',
    expTitle: 'Ibice & Serivisi za BK Arena',
    expSub:
      'Kuva mu byumba bya VIP bireba ikibuga kugeza kuri CIP Event Space na Plaza kuri KG 17 Ave.',
    tour3d: 'Tembera Ibice Byose mu 3D',
    inspect3d: 'Reba mu 3D',
    aboutKicker: 'Yafunguwe Kanama 2019 · Kigali, Rwanda',
    aboutTitle: 'Ibyerekeye BK Arena',
    contactKicker: 'Twandikire',
    inquiryTitle: 'Gutegura Ibikorwa, VIP & Ibindi Bibazo',
    sendInquiry: 'Ohereza Ubutumwa',
    inquiryDone: 'Ubutumwa Bwakiriwe',
    addressLabel: 'Aderesi',
    phoneLabel: 'Telefoni',
    emailLabel: 'Imeyili',
  },
  admin: {
    portalTitle: 'Ubuyobozi bwa BK Arena',
    portalSub: 'Urubuga rw’abakozi rwubahiriza uburenganzira bwa buri rwego.',
    signIn: 'Injira mu Buyobozi',
    demoCreds: 'Konti z’Ikitegererezo z’Abakozi (RBAC)',
    opsTitle: 'Ibiro by’Ibikorwa bya BK Arena',
    refresh: 'Vugurura',
    signOut: 'Sohoka',
    roleScopePrefix: 'Urwego Rwawe',
    tabs: {
      overview: 'Incamake',
      events: 'Ibikorwa',
      tickets: 'Amatumiza & Amatike',
      gate: 'Irembo QR',
      seating: 'Imyanya & Sitade',
      sponsors: 'Abaterankunga & LED',
      promotions: 'Promosiyo',
      content: 'Imiterere CMS',
      staff: 'Abakozi & RBAC',
      analytics: 'Imibare & Ubugenzuzi',
    },
  },
  footer: {
    tagline:
      'Sitade nini itwikiriye muri Afurika y’Iburasirazuba yakira abantu 10,000 mu mikino, ibitaramo n’inama i Kigali.',
    operatedBy: 'Icungwa na QA Venue Solutions Rwanda',
    partnerWith: 'Ku bufatanye na Minisiteri ya Siporo',
    quickLinks: 'Ibice by’Urubuga',
    visitHeading: 'Sura BK Arena',
    demoNotice: 'Urubuga rw’Ikitegererezo · Imyanya ihindurwa & kwishyura bya Demo.',
  },
  spaces: {
    'arena-bowl': {
      name: 'Ikibuga Nyamukuru (Arena Bowl)',
      tagline: 'Sitade Ihindurwa mu Byiciro Byinshi',
      description: 'Ishobora kwakira abantu 10,000 (Large Bowl), 5,516 (Medium Bowl), cyangwa ubuso bwa 1,800 m².',
    },
    'vip-suites': {
      name: 'Ibyumba bya VIP',
      tagline: 'Ubwakizi bwihariye hejuru y’ikibuga',
      description: 'Ibyumba byihariye bitanga amafunguro n’ibinyobwa byo ku rwego rwo hejuru n’aho kurebera neza.',
    },
    plaza: {
      name: 'Plaza',
      tagline: 'Ikibanza kinini cyo hanze imbere ya KG 17 Ave',
      description: 'Ikibanza kigaragarira abagenzi barenga 170,000 ku munsi, kiberamo ibikorwa byo kwamamaza n’ibirori byo hanze.',
    },
    'sponsors-lounge': {
      name: 'Icyumba cy’Abaterankunga',
      tagline: 'Kwakira abafatanyabikorwa n’abashyitsi babo',
      description: 'Ahantu hagenewe abaterankunga bakirira abashyitsi babo bafite igikoni cyihariye.',
    },
    'press-conference-room': {
      name: 'Icyumba cy’Itangazamakuru',
      tagline: 'Ibiganiro n’itangazamakuru n’amahugurwa',
      description: 'Icyumba gifite Wi-Fi yihuta n’ibyuma by’amajwi byabugenewe mu biganiro nyuma y’imikino.',
    },
    'cip-event-space': {
      name: 'Icyumba cya CIP',
      tagline: 'Ibirori, amafunguro ya gala n’inama',
      description: 'Icyumba cyakira abashyitsi barenga 250 mu birori byiyubashye hafi y’irembo rya VIP.',
    },
    'fitness-centre': {
      name: 'Ikigo cya Siporo (Gym)',
      tagline: 'Imyitozo y’abakinnyi n’abanyamuryango',
      description: 'Gym ifite ibikoresho byose bya siporo ku makipe yaje mu marushanwa n’abakora siporo buri munsi.',
    },
    'meeting-rooms': {
      name: 'Ibyumba by’Inama',
      tagline: 'Inama z’ubuyobozi n’amahugurwa',
      description: 'Ibyumba bitandukanye by’inama bifite abahanga mu ikoranabuhanga n’amashusho.',
    },
    'public-concourses': {
      name: 'Inzira Rusange (Concourses)',
      tagline: 'Inzira zizengurutse sitade n’amaduka',
      description: 'Inzira zo hasi n’izo hejuru zirimo imiryango 101–122 & 201–222 n’amashami 13 y’amafunguro.',
    },
  },
  chat: {
    greeting: "Muraho! Murakaza neza kuri BK Arena Kigali.",
    whereToSit: "Mushaka kwicara he?",
    whichSide: "Muhitamo uruhande rw'arena?",
    sectionsFound: "Twabonetse ibice {n}. Kanda ku gice:",
    noSections: "Nta bice bihuye. Gerageza guhindura igiciro.",
    changeTier: "Hindura icyiciro",
    changeSide: "Hindura uruhande",
    anyySide: "Uruhande urwo ari rwo rwose",
    anyySideHint: "Erekana ibice byose",
    seatsOpen: "intebe ziraboneka",
    from: "guhera kuri",
    findBest: "Nshakire intebe nziza",
    findBestSub: "Tuzakuhitiramo intebe zifite igiciro kihuye",
    tickets: "Amatike",
    maxPrice: "Igiciro ntarengwa",
    niceChoice: "Hitamo neza!",
    tapToZoom: "Kanda ku gice ukinjire.",
    online: "Umufasha w'intebe - arahari",
    seatAssistant: "BK Arena",
    browse: "Reba",
    pickSeat: "Hitamo intebe",
    back: "Subira",
    inBasket: "Iri mu gikapu",
    holding: "Turabika...",
    add: "Shyiramo",
    sections: "ibice",
    seatStatus: { available: "Irahari", sold: "Yaguzwe", reserved: "Ibitse", blocked: "Ntirahari" },
    checkoutTitle: "Byarangiye!",
    checkoutMsg: "Intebe zawe zibitswe iminota 10. Rangiza itumiza mbere y'igihe kirangira.",
    checkoutCta: "Jya kwishyura",
    checkoutDone: "Rangira",
  },
};

const FR_BUNDLE: TranslationBundle = {
  nav: {
    home: 'Accueil',
    events: 'Événements',
    explore: 'Explorer',
    experiences: 'Expériences',
    about: 'À propos',
    contact: 'Contact',
    myTickets: 'Mes Billets',
    buyTickets: 'Acheter Billets',
    basket: 'Panier',
    admin: 'Admin',
    nextDemoEvent: 'Prochain Événement Démo',
  },
  hero: {
    positioning: 'KIGALI, RWANDA · HUB ÉVÉNEMENTIEL D’AFRIQUE',
    headline: 'PLUS QU’UN LIEU.\nUNE EXPÉRIENCE.',
    subheadline:
      'Vivez des moments inoubliables de sport, de musique et de culture à BK Arena, Kigali.',
    primaryCta: 'EXPLORER L’ARÈNE',
    secondaryCta: 'DÉCOUVRIR LES ÉVÉNEMENTS',
    seatMapCta: 'Plan 3D',
    scrollPrompt: 'DÉFILER OU EXPLORER EN 3D',
  },
  home: {
    statLargeLabel: 'Grande Capacité',
    statLargeSub: 'Niveaux Inférieur & Supérieur',
    statMediumLabel: 'Configuration Moyenne',
    statMediumSub: 'Niveau Inférieur Uniquement',
    statFloorLabel: 'Surface du Parterre',
    statFloorSub: 'Sports, Concerts & Expos',
    statFootprintLabel: 'Emprise Architecturale',
    statFootprintSub: 'Couronne Acier Imigongo',
    smartTicketingTag: 'Billetterie Intelligente & Plan 3D',
    upcomingTitle: 'Événements de Démonstration à Venir',
    viewAllEvents: 'Voir Tous les Événements & Calendrier',
    demoEventBadge: 'DÉMO',
    fromLabel: 'À partir de',
    detailsBtn: 'Détails',
    buyTicketsBtn: 'Billetterie',
    archTag: 'Espaces Architecturaux',
    spacesTitle: 'Explorez 9 Espaces Emblématiques en 3D',
    spacesDesc:
      'Conçue par Yazgan Design Architecture avec une façade perforée inspirée de l’Imigongo rwandais, BK Arena s’adapte au basketball, volleyball, concerts, sommets et salons.',
    launchExplorer: 'Lancer l’Explorateur 3D',
    imigongoTag: 'Patrimoine Architectural Imigongo',
    imigongoTitle: 'Un Phare Lumineux sur Kigali',
    imigongoDesc:
      'Inspirée des spirales, chevrons et losanges géométriques de l’Imigongo, la couronne en bronze rétroéclairée rayonne sur la capitale rwandaise.',
    bowlConfigsTag: 'Configurations Modulaires',
    bowlConfigsTitle: 'Conçue pour Chaque Envergure',
  },
  explore: {
    arenaMode: 'Mode de l’Arène',
    modes: {
      BASKETBALL: 'Basketball',
      VOLLEYBALL: 'Volleyball',
      CONCERT: 'Concerts',
      CONFERENCE: 'Conférences',
      EXHIBITION: 'Expositions',
    },
    pausePlay: 'Pause',
    playSequence: 'Animer le Jeu',
    resetView: 'Réinitialiser',
    facilitiesHeading: 'Espaces BK Arena',
    dragHint: 'Pivoter 3D · Zoom',
    chooseSeatsFor: 'Choisir Places',
    walkInside: 'Inspecter',
    overviewView: 'Vue Globale',
  },
  events: {
    kicker: 'BK Arena · Calendrier de Kigali',
    title: 'Découvrir les Événements',
    subtitle:
      'Les fiches ci-dessous sont des événements de démonstration configurés sur les plans 3D basketball, volleyball, concert, conférence et exposition.',
    gridBtn: 'Grille',
    calendarBtn: 'Calendrier',
    featuredBadge: 'Événement Démo à la Une',
    searchPlaceholder: 'Rechercher basketball, concerts, sommets, expos...',
    allCategories: 'Toutes Catégories',
    noEventsTitle: 'Aucun événement trouvé',
    noEventsDesc: 'Essayez de modifier votre recherche ou de changer de catégorie.',
    seatsOpen: 'places disponibles',
    startingFrom: 'À partir de',
    backToEvents: 'Retour aux Événements',
    select3dSeats: 'Choisir Places 3D',
    dateLabel: 'Date',
    doorsStartLabel: 'Ouverture & Début',
    configOverview: 'Configuration de l’Arène',
    ticketCategoriesTitle: 'Catégories de Billets',
    interactiveSeatsAvail: 'sièges interactifs disponibles',
    openSeatMap: 'Ouvrir le Plan 3D Interactif',
  },
  ticketing: {
    eventDetails: 'Détails',
    allSections: 'Toutes Sections',
    backToSection: 'Retour Section',
    resetCamera: 'Réinitialiser Vue',
    view2d: 'Plan 2D',
    view3d: 'Vue 3D',
    stepSection: '1. Section',
    stepSeat: '2. Siège',
    stepCheckout: '3. Paiement',
    pickSection: 'Choisir une section',
    pickSectionSub: 'Cliquez sur une section ou un fauteuil 3D, ou utilisez Meilleure Place.',
    ticketsCount: 'Billets',
    maxPrice: 'Prix max par billet',
    seatingArea: 'Zone',
    accessibleOnly: 'Accès PMR uniquement',
    bestAvailable: 'Meilleure Place Disponible',
    findingSeats: 'Recherche...',
    movePointer: 'Déplacez le Curseur pour Regarder Autour de Vous',
    ticketType: 'Type de Billet',
    ticketPrice: 'Prix du Billet',
    addToBasket: 'Ajouter au Panier',
    inBasketView: 'Dans le Panier — Voir',
    holdingSeat: 'Réservation...',
    pickAnother: 'Choisir un autre siège',
    available: 'Disponible',
    selected: 'Sélectionné',
    reserved: 'Réservé',
    sold: 'Vendu',
    accessible: 'Accessible',
    provisionalNote:
      'Géométrie provisoire configurable (101–122, 201–222, VIP A1–H1) · RWF',
    areaAny: 'Toutes',
    areaLower: 'Tribune Basse',
    areaUpper: 'Tribune Haute',
    areaVip: 'VIP',
    areaCourtside: 'Bord Terrain',
    areaFloor: 'Parterre',
  },
  basket: {
    title: 'Votre Panier Billetterie',
    holdActive: 'Maintien Serveur Actif (10 min)',
    emptyTitle: 'Votre panier est vide',
    emptySub: 'Sélectionnez des fauteuils sur le plan 3D pour lancer une réservation temporaire.',
    openMap: 'Ouvrir le Plan 3D',
    remove: 'Retirer',
    totalLabel: 'Total',
    checkout: 'Passer au Paiement',
    returnMap: 'Retour au Plan',
  },
  checkout: {
    returnMap: 'Retour au Plan des Sièges',
    demoBannerTitle: 'Environnement de Paiement Simulé (Démo)',
    demoBannerBody:
      'Adaptateurs simulés MTN MoMo, Airtel Money et Carte Bancaire. Aucun débit réel n’est effectué ; les billets QR signés sont enregistrés dans PostgreSQL.',
    formTitle: 'Coordonnées & Paiement',
    fullName: 'Nom Complet *',
    email: 'Adresse Email *',
    phone: 'Téléphone (+250 ou Intl) *',
    country: 'Pays *',
    promoCode: 'Code Promo (Optionnel — testez KIGALI10)',
    paymentAdapter: 'Moyen de Paiement (Mode Démo)',
    completeOrder: 'Valider la Commande Démo',
    simulating: 'Génération des Billets QR...',
    orderSummary: 'Récapitulatif',
    emptySummary: 'Aucun siège réservé. Retournez sur le plan 3D.',
    totalRwf: 'Total (RWF)',
    confirmedTitle: 'Paiement Simulé Confirmé',
    emailPlaceholderLog: 'Confirmation Email Enregistrée (Placeholder)',
    openWallet: 'Voir Mes Billets & Vérificateur QR',
    browseMore: 'Autres Événements',
  },
  tickets: {
    kicker: 'Billets Mobiles & Vérification Base de Données',
    title: 'Mes Billets & Vérification QR',
    subtitle:
      'Retrouvez vos billets avec la référence (ex. BKA-DEMO-2027-0001) ou l’email d’achat (visitor@kigali.rw).',
    searchPlaceholder: 'Référence (BKA-...) ou Email...',
    findBtn: 'Rechercher',
    searching: 'Recherche...',
    verifyTitle: 'Vérificateur d’Authenticité (Base + HMAC)',
    verifyDesc: 'Collez un QR (BK1:...) ou code billet pour vérifier sa validité en base.',
    verifyBtn: 'Vérifier le Billet',
    checking: 'Vérification...',
    printPdf: 'Imprimer / PDF',
    dbVerified: 'Certifié Base de Données',
  },
  info: {
    expKicker: 'Hospitalité · Espaces · VIP',
    expTitle: 'Expériences & Espaces BK Arena',
    expSub:
      'Des loges VIP surplombant le parquet à l’espace gala CIP de 250+ invités et la Plaza sur KG 17 Ave.',
    tour3d: 'Visiter Tous les Espaces en 3D',
    inspect3d: 'Inspecter en 3D',
    aboutKicker: 'Inaugurée en Août 2019 · Kigali, Rwanda',
    aboutTitle: 'À propos de BK Arena',
    contactKicker: 'Contact',
    inquiryTitle: 'Événements, Hospitalité VIP & Renseignements',
    sendInquiry: 'Envoyer la Demande',
    inquiryDone: 'Demande Enregistrée',
    addressLabel: 'Adresse',
    phoneLabel: 'Téléphone',
    emailLabel: 'Email',
  },
  admin: {
    portalTitle: 'Portail d’Administration BK Arena',
    portalSub: 'Console protégée par rôles pour événements, billetterie, finances, arène et contrôle d’accès.',
    signIn: 'Connexion Administration',
    demoCreds: 'Comptes Personnel de Démonstration (RBAC)',
    opsTitle: 'Centre de Commandement BK Arena',
    refresh: 'Actualiser',
    signOut: 'Déconnexion',
    roleScopePrefix: 'Périmètre du Rôle',
    tabs: {
      overview: 'Vue Globale',
      events: 'Événements',
      tickets: 'Réservations & Billets',
      gate: 'Scanner Porte QR',
      seating: 'Sièges & Tribunes',
      sponsors: 'Sponsors & LED',
      promotions: 'Promotions',
      content: 'Contenu CMS',
      staff: 'Équipe & RBAC',
      analytics: 'Analytique & Audit',
    },
  },
  footer: {
    tagline:
      'La plus grande arène couverte d’Afrique de l’Est (10 000 places) dédiée au sport, aux concerts, aux conférences et à la culture à Kigali.',
    operatedBy: 'Gérée par QA Venue Solutions Rwanda',
    partnerWith: 'En partenariat avec le Ministère des Sports',
    quickLinks: 'Navigation',
    visitHeading: 'Visiter BK Arena',
    demoNotice:
      'Plateforme de démonstration · Configuration provisoire des sièges et paiements simulés.',
  },
  spaces: {
    'arena-bowl': {
      name: 'Cuvette Principale (Arena Bowl)',
      tagline: 'Arène Polyvalente Haute Capacité',
      description: 'Modulable en 10 000 places (Large), 5 516 places (Medium) ou 1 800 m² au sol.',
    },
    'vip-suites': {
      name: 'Loges VIP',
      tagline: 'Galerie d’Hospitalité Privée',
      description: 'Loges privatives avec vue panoramique sur le terrain et restauration 5 étoiles.',
    },
    plaza: {
      name: 'La Plaza',
      tagline: 'Parvis Public & Fan Zone KG 17 Ave',
      description: 'Esplanade extérieure visible par plus de 170 000 passants quotidiens pour activations et festivals.',
    },
    'sponsors-lounge': {
      name: 'Salon des Sponsors',
      tagline: 'Accueil Partenaires & Exécutifs',
      description: 'Espace dédié aux partenaires avec cuisine intégrée et vue sur l’arène.',
    },
    'press-conference-room': {
      name: 'Salle de Conférence de Presse',
      tagline: 'Centre Médias & Briefings',
      description: 'Salle équipée Wi-Fi haut débit pour points presse, formations et diffusions.',
    },
    'cip-event-space': {
      name: 'Espace Événementiel CIP',
      tagline: 'Banquets, Galas & Cocktails',
      description: 'Salle modulable adjacente à l’entrée VIP accueillant plus de 250 convives.',
    },
    'fitness-centre': {
      name: 'Centre de Fitness',
      tagline: 'Conditionnement Athlétique Pro',
      description: 'Salle de sport complète pour les délégations sportives et entraînements.',
    },
    'meeting-rooms': {
      name: 'Salles de Réunion',
      tagline: 'Conseils & Séminaires',
      description: 'Salles équipées avec support audiovisuel dédié.',
    },
    'public-concourses': {
      name: 'Coursives Publiques',
      tagline: 'Circulation 360° & Portails',
      description: 'Coursives inférieure et supérieure desservant les blocs 101–122, 201–222 et 13 points restauration.',
    },
  },
  chat: {
    greeting: "Bienvenue a BK Arena Kigali !",
    whereToSit: "Ou souhaitez-vous vous asseoir ?",
    whichSide: "Quel cote de l'arene preferez-vous ?",
    sectionsFound: "Nous avons trouve {n} sections. Appuyez pour zoomer :",
    noSections: "Aucune section ne correspond. Ajustez le prix ou la categorie.",
    changeTier: "Changer de categorie",
    changeSide: "Changer de cote",
    anyySide: "Peu importe le cote",
    anyySideHint: "Afficher toutes les sections",
    seatsOpen: "places disponibles",
    from: "a partir de",
    findBest: "Trouvez les meilleures places",
    findBestSub: "Nous choisissons selon votre budget",
    tickets: "Billets",
    maxPrice: "Prix maximum",
    niceChoice: "Excellent choix !",
    tapToZoom: "Appuyez sur une section pour zoomer.",
    online: "Assistant sieges en ligne",
    seatAssistant: "BK Arena",
    browse: "Parcourir",
    pickSeat: "Choisir un siege",
    back: "Retour",
    inBasket: "Dans le panier",
    holding: "Reservation...",
    add: "Ajouter",
    sections: "sections",
    seatStatus: { available: "Disponible", sold: "Vendu", reserved: "Reserve", blocked: "Indisponible" },
    checkoutTitle: "Tout est pret !",
    checkoutMsg: "Vos places sont reservees pendant 10 minutes. Finalisez votre commande.",
    checkoutCta: "Passer a la caisse",
    checkoutDone: "Terminer",
  },
};

export const UI_BUNDLES: Record<SupportedLocale, TranslationBundle> = {
  en: EN_BUNDLE,
  rw: RW_BUNDLE,
  fr: FR_BUNDLE,
};

/** Alias for UI_BUNDLES — used by tests and consumers that import UI_COPY */
export const UI_COPY = UI_BUNDLES;

export function useTranslation() {
  const locale = useArenaStore((s) => s.locale);
  return {
    locale,
    t: UI_BUNDLES[locale] || EN_BUNDLE,
  };
}
