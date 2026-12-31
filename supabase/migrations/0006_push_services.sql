-- The daily job calls every saved device. Until now any https address could be saved as one, so a
-- signed-in person could make our server call an address of their choice. Only the services
-- browsers really use are allowed. The same list is in src/lib/push/message.ts.
alter table public.push_subscriptions
  add constraint push_subscriptions_known_service check (
    endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)/'
  );
