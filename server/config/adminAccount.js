// The single admin login. OTP codes and reset links are only ever sent to this address.
const ADMIN_EMAIL = 'sunlightrealtors@gmail.com';
// Used once, when the account is first created or moved over. A later password reset is never overwritten.
const INITIAL_ADMIN_PASSWORD = 'Admin@123';
const LEGACY_ADMIN_EMAIL = 'admin@sunlightrealtors.in';

module.exports = { ADMIN_EMAIL, INITIAL_ADMIN_PASSWORD, LEGACY_ADMIN_EMAIL };
