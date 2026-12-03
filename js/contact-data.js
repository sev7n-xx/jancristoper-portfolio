/* ==========================================================================
   CONTACT: the one file to edit for the "Currently" block and the form.

   availability   the line with the pulsing dot.
   replyTime      how quickly you usually answer. TODO: keep this only if it is
                  true for you; change or delete the text if it is not.
   socials        the links under "Currently". Delete a whole { ... } entry to
                  remove it, or set its url to '' and it will not be shown.
   formEndpoint   where the contact form sends its message.
                    ''  (empty)  the form opens the visitor's email app with
                                 the message already written. Many visitors have
                                 no email app set up, so nothing arrives.
                    'https://formspree.io/f/xxxxxxx'
                                 sends for real through Formspree.
                                 THIS IS THE CURRENT SETTING.
                    'https://formspree.io/f/xxxxxxx'
                                 paste your Formspree form address between the
                                 quotes and the message is sent for real,
                                 without leaving the page. The form already has
                                 the spam trap and the success and error
                                 messages Formspree needs.

   Your email address is not here: it is in index.html, on the large link in
   the Contact section (search for data-copy-email).
   The place name for the live clock comes from js/content.js.
   ========================================================================== */

window.CONTACT = {
  availability: 'Open to projects',
  replyTime: 'Typically replies within 24 hours',
  // Sends the message through Formspree to the email set on your Formspree form.
  formEndpoint: 'https://formspree.io/f/meakjkwe',
  socials: [
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/jancristoper-formentera-80127340a' },
    { label: 'Instagram', url: 'https://www.instagram.com/emn.jan_' },
    { label: 'GitHub', url: 'https://github.com/sev7n-xx' }
  ]
};
