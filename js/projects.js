/* ==========================================================================
   PROJECTS: the one file to edit when you add or change a project.

   Each project:
     title        shown in Cormorant under the image
     category     must match one of CATEGORIES below (it becomes the filter)
     year         shown beside the category
     description  one line, kept short
     image        path to the picture. Any ratio works; it is cropped to fit.
                  Use screenshots (.jpg or .webp), about 1440 to 1600px wide.
     alt          describes the picture for screen readers
     focus        optional: which part of the picture stays visible when the card
                  crops it, e.g. '30% 0%' (left/right, top/bottom). Default: centre.
     url          where "View Project" goes (a case study, the live site, GitHub)

   The first project is shown large, the next small, then the rows alternate.
   Numbers (01, 02 ...) follow the order of this list.
   Write every study in the first person ("I built ...") about your own part
   only. Do not state a team size, and do not claim work you did not do.

   CASE STUDY PAGE (project.html?slug=<slug>)
   Every project gets a case-study page from the same template. Add a `slug`
   (the web address part, lowercase with hyphens) and, for the full story, a
   `study` object. Every part of `study` is optional; whatever is missing is
   simply left out of the page.

     study: {
       summary:  'One sentence under the title.',
       client:   'Who it was for',
       role:     'Your job title on this project (short, shown in the info row)',
       built:    'First person, one or two sentences: "I built ...". Shown under the summary as "What I built".',
       tools:    'Tool, Tool, Tool',
       links:    [ { label: 'Live site', url: 'https://...' },
                   { label: 'GitHub',    url: 'https://github.com/...' } ],   // buttons under the info row.
                                                                              // A link with an empty url is simply not shown,
                                                                              // so you can paste the address in later.
       hero:     'public/projects/....jpg',  heroAlt: '...',
       overview: ['paragraph', 'paragraph'],            // the challenge
       process:  [                                      // any mix, in any order
         { type: 'text', heading: 'Optional', body: ['paragraph'] },
         { type: 'full', image: '...', alt: '...', caption: 'Optional' },
         { type: 'pair', images: [ { image: '...', alt: '...' }, { image: '...', alt: '...' } ] }
       ],
       quote:    { text: 'Pull quote', cite: 'Optional' },
       outcome:  ['paragraph'],
       results:  [ { value: 0, pad: 2, suffix: '', label: 'What the number counts' } ]  // 2 or 3 real, provable facts only.
                                                                                // Leave it out when you have none.
     }

   The "Next project" panel at the bottom goes to the next item in this list
   (and wraps round to the first after the last).
   ========================================================================== */

window.PROJECTS_ALL_URL = '#projects'; // where "View all projects" goes (e.g. your GitHub)

window.CATEGORIES = ['Web', 'Tools'];

window.PROJECTS = [
  {
    slug: 'mrl-omnitrack',
    title: 'MRL OMNITRACK',
    category: 'Web',
    year: 2026,
    description: 'A logistics operations console for shipments, fleet, drivers and billing, with a phone-friendly driver portal.',
    image: 'public/projects/omnitrack-card.jpg',
    alt: 'MRL OMNITRACK operations dashboard with shipment totals, a freight volume chart and a status split',
    url: 'project.html?slug=mrl-omnitrack',
    study: {
      summary: 'One system where dispatchers manage shipments, fleet and drivers, and drivers log trips, expenses and deliveries from their phones.',
      client: 'Mabuhay Regional Logistics', // TODO: confirm the client name, or write \u201cPersonal project\u201d if it is not a real client
      role: 'Full stack developer',
      built: 'I built both sides of the system: the administrator console and the driver portal, and the Supabase database, login and approval flow behind them.',
      tools: 'HTML, Tailwind CSS, JavaScript, Supabase, Node.js, SQLite, Netlify',
      links: [
        { label: 'Live site', url: 'https://mrl-omnitruck-bull.netlify.app/' },
        { label: 'GitHub', url: '' } // TODO: paste the OMNITRACK GitHub address between the quotes
      ],
      hero: 'public/projects/omnitrack-dashboard.jpg',
      heroAlt: 'MRL OMNITRACK operations dashboard',
      overview: [
        'A freight company runs on small updates: a truck leaves, a parcel is delivered, a driver pays for fuel, someone asks for leave. When each of those lives in a different chat, sheet or notebook, dispatchers spend the day chasing information instead of using it.',
        'The goal was one system with two doors. Administrators get an operations console, and drivers get a simple portal that works on a phone, both reading from the same data.'
      ],
      process: [
        { type: 'text', heading: 'Two roles, two interfaces', body: [
          'Each person only sees what their job needs. Administrators land on a console with the dashboard, shipments, fleet, drivers, customers, billing, reports and settings. Drivers land on a portal with home, my trips, expenses, my vehicle and profile. Anyone who opens the other role\u2019s address is sent back to their own side.'
        ] },
        { type: 'pair', images: [
          { image: 'public/projects/omnitrack-login.jpg', alt: 'Sign-in page with an Admin and Employee switch' },
          { image: 'public/projects/omnitrack-drivers.jpg', alt: 'Drivers and crew dispatch page with driver status, safety index and assigned rig' }
        ] },
        { type: 'text', heading: 'Shipments you can follow', body: [
          'The shipments page is the dispatcher\u2019s main screen: every consignment with its route, assigned driver and unit, ETA and status, filterable by origin, destination and date. When a driver starts or delivers a trip, it shows up here within about 15 seconds.'
        ] },
        { type: 'full', image: 'public/projects/omnitrack-shipments.jpg', alt: 'Freight shipments table with status tabs, filters, routes, drivers and amounts', caption: 'Shipments and waybills: status tabs, filters and one row per consignment.' },
        { type: 'text', heading: 'Fleet and drivers, live', body: [
          'The fleet view shows each unit\u2019s health and maintenance status, and a unit with an assigned driver shows that driver\u2019s live status. Drivers capture the receiver\u2019s signature and a delivery photo as proof of delivery, and attach receipt photos to expenses.'
        ] },
        { type: 'full', image: 'public/projects/omnitrack-fleet.jpg', alt: 'Fleet and asset telematics page with unit list and health status', caption: 'Fleet and telematics: unit status, depot and maintenance at a glance.' },
        { type: 'text', heading: 'Billing and reports', body: [
          'Back-office staff get invoicing with an accounts-receivable summary, and a reports page for on-time rate, fuel use and route margins.'
        ] },
        { type: 'pair', images: [
          { image: 'public/projects/omnitrack-billing.jpg', alt: 'Freight invoicing page with receivables summary and invoice table' },
          { image: 'public/projects/omnitrack-reports.jpg', alt: 'Corridor performance and fleet analytics report' }
        ] },
        { type: 'text', heading: 'Approvals, notifications and a data viewer', body: [
          'Leave requests and driver expenses arrive on one Approvals page, where an administrator can approve, reject or reopen each one, and the driver is notified of the result. I also built a small Node server that stores the prototype\u2019s state in a SQLite file, with a database viewer for live tables and a read-only SQL box, so I could check what the app was really saving.'
        ] }
      ],
      outcome: [
        'The result is a working end-to-end prototype of a small logistics operation: a shipment can be assigned, driven, proved and billed inside one system, with both roles looking at the same data.',
        'It is still a prototype. Some administrator screens, such as billing and reports, are static mock-ups, and driver alerts only work while the app is open. Both are listed as next steps.'
      ],
      results: [
        { value: 2, pad: 2, label: 'User roles' },
        { value: 8, pad: 2, label: 'Admin modules' },
        { value: 5, pad: 2, label: 'Driver screens' }
      ]
    }
  },
  {
    slug: 'e-barangay',
    title: 'E-Barangay',
    category: 'Web',
    year: 2026,
    description: 'A document request system for San Vicente, Sto. Tomas, with a resident website and an office app.',
    image: 'public/projects/ebarangay-login.jpg',
    alt: 'E-Barangay sign-in page over a photo of the campus gate',
    url: 'project.html?slug=e-barangay',
    study: {
      summary: 'A website and an office app that let residents request barangay documents without queuing at the hall.',
      client: 'Barangay San Vicente, Sto. Tomas, Batangas',
      role: 'Full stack developer',
      built: 'I built the resident website and the Supabase database behind it, and designed the request flow that collects each document\u2019s details once.',
      tools: 'HTML, CSS, JavaScript, Java, Supabase, Netlify',
      links: [
        { label: 'Live site', url: 'https://e-barangay-online-request.netlify.app/' },
        { label: 'GitHub', url: '' } // TODO: paste the E-Barangay GitHub address between the quotes
      ],
      hero: 'public/projects/ebarangay-login.jpg',
      heroAlt: 'E-Barangay sign-in page',
      overview: [
        'Getting a barangay clearance or certificate usually means a trip to the hall, a paper form and a wait. For residents with jobs or classes, that is half a day gone for one signature.',
        'The goal was to move the request online: a simple website where a resident asks for a document, and an app for barangay staff to review, process and track every request in one place.'
      ],
      process: [
        { type: 'text', heading: 'Start with the paperwork', body: [
          'I began by listing every document the barangay issues and the information each one needs. Many forms asked for the same details, so I designed one clear request flow that collects them once.'
        ] },
        { type: 'full', image: 'public/projects/ebarangay-resident-dashboard.jpg', alt: 'Resident dashboard showing request counts, hall hours and the monthly limit', caption: 'The resident dashboard: request status at a glance, hall hours and the monthly limit.' },
        { type: 'text', body: [
          'I built the resident website and the data behind it, so what residents submit arrives in the staff app already in order.'
        ] },
        { type: 'pair', images: [
          { image: 'public/projects/ebarangay-login.jpg', alt: 'Sign-in page for residents and officials' },
          { image: 'public/projects/ebarangay-signup.jpg', alt: 'Create-account page for new residents' }
        ] },
        { type: 'text', body: [
          'Staff needed the opposite view: a plain list of requests with a status they can change in one click. I kept it table-first and quiet, because it gets used all day.'
        ] },
        { type: 'full', image: 'public/projects/ebarangay-official-dashboard.jpg', alt: 'Official dashboard with request totals and items needing attention', caption: 'The official dashboard: totals, what needs attention and requests received today.' },
        { type: 'full', image: 'public/projects/ebarangay-official-requests.jpg', alt: 'Manage Requests table with status filters and a View action per request', caption: 'Manage Requests: filter by status, document or date and open any request.' }
      ],
      quote: { text: 'A form should feel like a conversation, not a hurdle.', cite: 'My design principle' },
      outcome: [
        'The result is a connected system: residents submit a request from any device, and the office sees it the moment it arrives, with the same details every time.',
        'The data lives in a shared Supabase database, and the site is set up to deploy on Netlify. An earlier Java version of the backend is kept in the repository for reference.'
      ],
      // TODO: confirm these two facts are right, or replace them with numbers you can prove
      // (for example how many document types the system handles).
      results: [
        { value: 2, pad: 2, label: 'Connected apps' },
        { value: 1, pad: 2, label: 'Shared database' }
      ]
    }
  },
  {
    slug: 'techspartan-pc-builder',
    title: 'TechSpartan PC Builder',
    category: 'Web',
    year: 2025,
    description: 'A budget-based PC build recommender with bottleneck estimates, example builds and a parts guide.',
    image: 'public/projects/techspartan-hero.jpg',
    alt: 'TechSpartan PC Builder home page with the red Spartan logo',
    url: 'project.html?slug=techspartan-pc-builder',
    study: {
      summary: 'A website that turns a budget and a few preferences into a balanced PC build, and warns when one part would hold back another.',
      client: 'BatStateU JPLPC Malvar',
      role: 'Developer',
      built: 'I built the single-page site, the builder form and the plain JavaScript recommendation script, then added example builds, a parts guide, FAQ, privacy and terms pages, a members page, a loading screen and a chat helper.',
      tools: 'HTML, CSS, JavaScript',
      links: [
        // TODO: this address is a one-deploy Netlify link. Replace it with the site's main Netlify address if you have one.
        { label: 'Live site', url: 'https://6ab61e5d8daf82e8857a91cf--techspartan.netlify.app/' },
        { label: 'GitHub', url: '' } // TODO: paste the TechSpartan GitHub address between the quotes
      ],
      hero: 'public/projects/techspartan-hero.jpg',
      heroAlt: 'TechSpartan PC Builder home page',
      overview: [
        'Choosing PC parts is confusing for first-time buyers: it is hard to tell whether a processor and graphics card suit each other, or how far a budget will stretch.',
        'I built a single-page site where you enter a budget, pick CPU and GPU brands, RAM size and a performance level, and get a recommended build back.'
      ],
      process: [
        { type: 'text', body: [
          'The builder form feeds a small recommendation script written in plain JavaScript. It also compares CPU and GPU tiers to give an approximate bottleneck estimate, so a buyer can see when one part limits the other.'
        ] },
        { type: 'full', image: 'public/projects/techspartan-builder.jpg', alt: 'The PC Builder form with budget and preference fields', caption: 'The builder form: budget, brands, RAM and performance level.' },
        { type: 'text', body: [
          'Around the builder I added example builds, a parts information section, FAQ, privacy and terms pages, a members page, a loading screen and a chat helper.'
        ] }
      ],
      outcome: [
        'The result is a friendly, no-framework site that gives a sensible starting build in a few clicks and explains the trade-offs.'
      ]
    }
  },
  {
    slug: 'e-barangay-desktop',
    title: 'E-Barangay Desktop',
    category: 'Tools',
    year: 2026,
    description: 'A Python desktop app for barangay reports, clearances, IDs and records, with charts and PDF export.',
    image: 'public/projects/tulong-resident-dashboard.jpg',
    alt: 'E-Barangay Tulong System resident dashboard with report counts and emergency alerts',
    focus: '50% 0%',
    url: 'project.html?slug=e-barangay-desktop',
    study: {
      summary: 'An earlier, all-in-one barangay management app for Barangay San Vicente, built as a desktop program.',
      client: 'Barangay San Vicente, Sto. Tomas, Batangas',
      role: 'Developer',
      built: 'I built the desktop program: the resident side for filing and tracking reports and requests, and the official side for managing reports, with analytics charts and CSV and PDF export.',
      tools: 'Python, Tkinter, Matplotlib, ReportLab', // TODO: confirm. Your brief called this a Java app, but the screens and the r\u00e9sum\u00e9 say Python and Tkinter.
      links: [
        { label: 'GitHub', url: '' } // TODO: paste the E-Barangay Desktop GitHub address between the quotes
      ],
      hero: 'public/projects/tulong-resident-dashboard.jpg',
      heroAlt: 'E-Barangay Tulong System resident dashboard',
      overview: [
        'Before the web version, I built the idea as a desktop app: one program where residents file reports and requests, and officials manage everything.'
      ],
      process: [
        { type: 'text', heading: 'The resident side', body: [
          'Residents land on a personal dashboard with their report counts and any recent emergency alerts. From the sidebar they can submit an incident report, track it by reference number, send a suggestion, or request a clearance, an ID, a document or an appointment.'
        ] },
        { type: 'full', image: 'public/projects/tulong-submit-report.jpg', alt: 'Submit a Report form with purok, address, issue type and urgency level', caption: 'Submit a Report: purok, issue type, urgency and a detailed description.' },
        { type: 'full', image: 'public/projects/tulong-track-reports.jpg', alt: 'Track My Reports list showing each report moving from Submitted to Active to Resolved', caption: 'Track My Reports: every report shows its progress from Submitted to Resolved.' },
        { type: 'text', heading: 'The official side', body: [
          'Officials get an overview of all reports, which purok has the most, and how many have not been reviewed yet. They can filter the report database, assign cases, add comments and resolve them.',
          'Data is stored in local JSON files, and reports can be exported as CSV or PDF.'
        ] },
        { type: 'full', image: 'public/projects/tulong-official-dashboard.jpg', alt: 'Official dashboard with totals, hotspot purok and a table of recent reports', caption: 'The official dashboard: totals, hotspot purok and the latest reports.' },
        { type: 'full', image: 'public/projects/tulong-reports-database.jpg', alt: 'Reports Database table with filters for purok, priority and assignee', caption: 'Reports Database: filter by purok, priority or assignee.' },
        { type: 'full', image: 'public/projects/tulong-analytics.jpg', alt: 'System Analytics with a bar chart and a pie chart of reports by issue type', caption: 'System Analytics: reports by issue type, drawn with Matplotlib.' }
      ],
      outcome: [
        'This version taught me what the barangay really needs, and it became the starting point for the connected web system, E-Barangay.'
      ]
    }
  },
  {
    slug: 'red-spartans-bulletin-prototype',
    title: 'Red Spartans Bulletin Prototype',
    category: 'Web',
    year: 2026,
    description: 'A clickable design prototype for the student announcement portal: dashboard, alerts, saved notices and an admin side.',
    image: 'public/projects/bulletin-dashboard.jpg',
    alt: 'Student dashboard of the Red Spartans Bulletin prototype, in red and white',
    focus: '30% 0%',
    url: 'project.html?slug=red-spartans-bulletin-prototype',
    study: {
      summary: 'The screens I designed first: how a student reads, saves and gets alerted about campus announcements, and how staff post them.',
      client: 'BatStateU JPLPC Malvar',
      role: 'Designer',
      built: 'I designed the screens: the student dashboard, announcements, alerts and saved notices, the administrator side, and a mobile version of each.',
      tools: 'Stitch, HTML, Tailwind CSS',
      links: [
        { label: 'Live site', url: '' }, // TODO: paste the prototype\u2019s live address between the quotes
        { label: 'GitHub', url: '' }     // TODO: paste the Bulletin GitHub address between the quotes
      ],
      hero: 'public/projects/bulletin-dashboard.jpg',
      heroAlt: 'Student dashboard of the Red Spartans Bulletin prototype',
      overview: [
        'Before writing the real portal, I needed to decide what it should feel like and what each person needs to see. This prototype is that first answer, drawn as full screens for both students and administrators.'
      ],
      process: [
        { type: 'text', body: [
          'The student side opens on a dashboard: what is new today, what is urgent, what you saved, and what you have not read yet. Urgent advisories get their own highlighted banner so a class suspension is never buried.'
        ] },
        { type: 'full', image: 'public/projects/bulletin-announcements.jpg', alt: 'The all announcements page with category filters', caption: 'Announcements, filterable by department and category.' },
        { type: 'text', body: [
          'The administrator side lets staff create, edit and delete announcements, with a confirmation screen after each action. The prototype also covers sign in, registration, password recovery, notifications, saved items and profiles.'
        ] },
        { type: 'pair', images: [
          { image: 'public/projects/bulletin-login.jpg', alt: 'Sign-in screen' },
          { image: 'public/projects/bulletin-create.jpg', alt: 'Create announcement screen for administrators' }
        ] },
        { type: 'text', body: [
          'Students mostly read on their phones, so every screen was also drawn for mobile: a full notice with its category and attachments, an alerts feed with urgent items pinned first, and saved bookmarks you can open offline.'
        ] },
        { type: 'full', image: 'public/projects/bulletin-mobile.jpg', alt: 'Three phone screens: a notice detail, the alerts feed and saved bookmarks', caption: 'Mobile screens: notice detail, alerts and saved bookmarks.' }
      ],
      outcome: [
        'The prototype gave me one clear picture to build from. It became the reference for the working Red Spartans Bulletin portal.'
      ]
    }
  }
];
