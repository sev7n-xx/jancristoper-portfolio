/* ==========================================================================
   WHAT I BUILD AND TOOLKIT: the one file to edit for this section.
   (Section label: "What I Build" in index.html. The data keeps its SERVICES name.)

   SERVICES   3 to 4 rows. Each has a name, one short line, and where the
              row's arrow leads (url, default '#contact'). A row that leads to
              #contact scrolls there and starts the message with its inquiry
              line (only when the message box is empty or still holds a line
              set this way, so nothing the visitor typed is overwritten).
   TOOLKIT    Three columns of plain text: Languages, Tools and Skills.
              No logos, no levels, no percentages.
              Languages are what you write code in; Tools are the services and
              software you work with. Used in your own systems:
                MRL OmniTrack       HTML, Tailwind CSS, JavaScript, Supabase, Node.js, SQLite
                E-Barangay          HTML, CSS, JavaScript, Java, Supabase
                E-Barangay Desktop  Python, Tkinter
              Add a tool when you start using it for real; remove any you
              would not be comfortable being asked about.
   ========================================================================== */

window.SERVICES = [
  {
    name: 'Website Design',
    description: 'Responsive, accessible interfaces designed phone-first, in plain CSS or Tailwind CSS.',
    inquiry: 'Hi Jancristoper, I\u2019d like to talk about website design. ',
    url: '#contact'
  },
  {
    name: 'Web Development',
    description: 'Front ends in plain JavaScript and back ends in Node.js, wired to Supabase and shipped on Netlify.',
    inquiry: 'Hi Jancristoper, I\u2019d like to talk about web development. ',
    url: '#contact'
  },
  {
    name: 'Systems and Databases',
    description: 'Schemas, role-based access and approval workflows behind request forms, staff consoles and desktop apps.',
    inquiry: 'Hi Jancristoper, I\u2019d like to talk about a system or database. ',
    url: '#contact'
  }
];

window.TOOLKIT = [
  {
    title: 'Languages',
    items: ['HTML', 'CSS', 'JavaScript', 'Java', 'Python']
  },
  {
    title: 'Tools',
    items: ['Supabase', 'Netlify', 'Node.js', 'SQLite', 'Tailwind CSS', 'Tkinter', 'Git', 'GitHub']
  },
  {
    title: 'Skills',
    items: ['Role-based access (RBAC)', 'REST APIs & SQL', 'Full-stack architecture', 'Interface design', 'Database design']
  }
];
