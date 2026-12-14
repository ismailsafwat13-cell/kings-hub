// Cairo Kings Player Hub — settings.
// The URL and publishable key are designed to be public: the database's
// security rules protect the data. NEVER put the secret (sb_secret_...) key here.
window.KINGS_CONFIG = {
  supabaseUrl: 'https://vchtrokkpjyzrodahjfn.supabase.co',
  supabaseKey: 'sb_publishable_Qv8523-iKfXXQBnxCR_Ozg_yCakHMn3',

  // Shown to players on the Payments page. Fill these in.
  instapay: {
    handle: '',        // e.g. 'kingsclub@instapay'
    accountName: '',   // name shown in InstaPay
    phone: ''          // optional: InstaPay mobile number
  },
  dueDay: 1,            // fees are due on the 1st
  blockAfterDays: 60    // unpaid this long blocks next-season registration
};
