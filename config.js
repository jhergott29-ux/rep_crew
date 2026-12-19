// Rep Crew settings. The publishable key and the VAPID public key are meant to be public;
// Row Level Security keeps your data private, and the VAPID private key lives only in Supabase.
window.REPCREW_CONFIG = {
  url: 'https://clahgykqpgjdqlazjzgh.supabase.co',
  anonKey: 'sb_publishable_iPHPFrZ5rp9kQZ2lMo0owg_UdkT3Ug-',
  emailDomain: 'repcrew.app', // usernames become name@repcrew.app behind the scenes; no emails are sent
  vapidPublic: 'BA1UmI6V2-OYNaNUIXWp5dzBpDqQYDTJYNZZnNkAHVnMhml5DzITNFTFdpWU-5cCgoyj1-dpcoAFcWtQfhuSp0o'
};
