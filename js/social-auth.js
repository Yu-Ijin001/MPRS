// =============================================================================
// Social Authentication (Official Meta for Developers Facebook & Google OAuth)
// Michael's Private Resort Booking & Management System (MPRBMS)
// - Google Sign-In: Powered by Google Identity Services / OAuth 2.0 (No Firebase)
// - Facebook Sign-In: Powered by Meta for Developers Official SDK
// =============================================================================

// Automatically ensure page runs on 'localhost' rather than '127.0.0.1' for Meta/Google OAuth compliance
if (window.location.hostname === '127.0.0.1') {
  window.location.replace(window.location.href.replace('127.0.0.1', 'localhost'));
}

const META_APP_ID = '3541131026053806';
const GOOGLE_CLIENT_ID = '674774743812-gb9uab3lh95v5o1pvobatad2htcfkfme.apps.googleusercontent.com';
window.GOOGLE_CLIENT_ID = GOOGLE_CLIENT_ID;

// -----------------------------------------------------------------------------
// 1. Initialize Meta Facebook Official JavaScript SDK (connect.facebook.net)
// -----------------------------------------------------------------------------
function initFacebookSDK() {
  if (window.FB && typeof window.FB.init === 'function') {
    try {
      window.FB.init({
        appId: META_APP_ID,
        cookie: true,
        xfbml: true,
        version: 'v20.0'
      });
      window.__fbInitialized = true;
      console.log('✅ [Meta SDK] Facebook JavaScript SDK active (App ID: ' + META_APP_ID + ')');
    } catch (e) {
      console.warn('[Meta SDK] Facebook initialization notice:', e);
    }
  }
}

window.fbAsyncInit = initFacebookSDK;
if (typeof window.FB !== 'undefined') {
  initFacebookSDK();
}

// -----------------------------------------------------------------------------
// 2. Helper: Open Centered Popup Window
// -----------------------------------------------------------------------------
function openOAuthPopup(url, title, w = 550, h = 650) {
  const dualScreenLeft = window.screenLeft !== undefined ? window.screenLeft : window.screenX;
  const dualScreenTop = window.screenTop !== undefined ? window.screenTop : window.screenY;
  const width = window.innerWidth ? window.innerWidth : document.documentElement.clientWidth ? document.documentElement.clientWidth : screen.width;
  const height = window.innerHeight ? window.innerHeight : document.documentElement.clientHeight ? document.documentElement.clientHeight : screen.height;

  const left = ((width / 2) - (w / 2)) + dualScreenLeft;
  const top = ((height / 2) - (h / 2)) + dualScreenTop;
  const newWindow = window.open(url, title, `scrollbars=yes,width=${w},height=${h},top=${top},left=${left},status=no,menubar=no,toolbar=no`);
  if (window.focus && newWindow) newWindow.focus();
  return newWindow;
}

// -----------------------------------------------------------------------------
// 3. Main Social Login Flow (Real Google & Real Meta Facebook Engines)
// -----------------------------------------------------------------------------
async function startSocialLogin(providerName = 'google') {
  if (typeof clearAuthFeedback === 'function') {
    clearAuthFeedback();
  }

  const btn = document.querySelector(`.auth-social-${providerName}-btn`);
  const originalHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.style.opacity = '0.7';
  }

  try {
    if (providerName === 'google') {
      // -----------------------------------------------------------------------
      // REAL GOOGLE SIGN-IN ENGINE
      // -----------------------------------------------------------------------

      // If user opened via local file protocol (file:///), notify them to run via localhost
      if (window.location.protocol === 'file:') {
        const targetUrl = 'http://localhost:3000/index.html';
        const msg = `Google Sign-In requires an active HTTP/HTTPS origin. <br><a href="${targetUrl}" style="color:#2dd4bf; text-decoration:underline; font-weight:700;">Click here to switch to http://localhost:3000</a> to sign in with your Google account.`;
        if (typeof setAuthFeedback === 'function') {
          setAuthFeedback(msg, true);
        }
      }

      // Approach A: Direct Google Identity Services (GIS) Token Client
      if (window.google && window.google.accounts && window.google.accounts.oauth2) {
        await new Promise((resolve) => {
          const tokenClient = window.google.accounts.oauth2.initTokenClient({
            client_id: GOOGLE_CLIENT_ID,
            scope: 'email profile openid',
            prompt: 'select_account',
            callback: async (resp) => {
              if (resp && resp.access_token) {
                try {
                  const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                    headers: { Authorization: `Bearer ${resp.access_token}` }
                  });
                  const userInfo = await userInfoRes.json();
                  const googleProfile = {
                    uid: userInfo.sub || ('G-' + Date.now()),
                    provider: 'google',
                    name: userInfo.name || userInfo.email?.split('@')[0] || 'Google User',
                    email: userInfo.email || '',
                    phone: ''
                  };
                  if (typeof completeSocialLogin === 'function') {
                    await completeSocialLogin(googleProfile);
                  }
                  resolve(googleProfile);
                  return;
                } catch (uErr) {
                  console.error('[Google GIS] User info fetch error:', uErr);
                }
              }
              resolve(null);
            },
            error_callback: (err) => {
              console.log('[Google GIS] Popup closed or notice:', err);
              resolve(null);
            }
          });
          tokenClient.requestAccessToken({ prompt: 'select_account' });
        });
        return;
      }

      // Approach B: Direct Google OAuth 2.0 Popup Fallback (if GIS script is still loading)
      const redirectUri = window.location.origin + window.location.pathname;
      const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(GOOGLE_CLIENT_ID)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=${encodeURIComponent('openid email profile')}&prompt=select_account&state=mpr_google`;
      const gPopup = openOAuthPopup(googleAuthUrl, 'GoogleLogin', 550, 650);
      if (!gPopup) {
        throw new Error('Google Login popup was blocked by your browser. Please allow popups for this site.');
      }

      await new Promise((resolve) => {
        const onMessage = async (event) => {
          if (event.origin !== window.location.origin) return;
          if (!event.data || event.data.type !== 'mpr-google-oauth') return;
          window.removeEventListener('message', onMessage);
          clearInterval(closedCheck);
          if (event.data.profile && typeof completeSocialLogin === 'function') {
            await completeSocialLogin(event.data.profile);
          }
          resolve(event.data.profile || null);
        };
        window.addEventListener('message', onMessage);

        const closedCheck = setInterval(() => {
          if (gPopup.closed) {
            clearInterval(closedCheck);
            window.removeEventListener('message', onMessage);
            resolve(null);
          }
        }, 500);
      });
      return;

    } else if (providerName === 'facebook') {
      // -----------------------------------------------------------------------
      // REAL META FACEBOOK SIGN-IN ENGINE (Official Meta for Developers SDK)
      // -----------------------------------------------------------------------

      if (window.location.protocol === 'file:') {
        const targetUrl = 'http://localhost:3000/index.html';
        const msg = `Meta Facebook Login requires an active HTTP/HTTPS origin. <br><a href="${targetUrl}" style="color:#2dd4bf; text-decoration:underline; font-weight:700;">Click here to switch to http://localhost:3000</a> to continue with Facebook.`;
        if (typeof setAuthFeedback === 'function') {
          setAuthFeedback(msg, true);
        }
        const fbAuthUrl = `https://www.facebook.com/v20.0/dialog/oauth?client_id=${META_APP_ID}&redirect_uri=https://www.facebook.com/connect/login_success.html&response_type=token&scope=public_profile`;
        openOAuthPopup(fbAuthUrl, 'FacebookLogin', 600, 650);
        return;
      }

      initFacebookSDK();

      if (window.FB && typeof window.FB.login === 'function') {
        await new Promise((resolve) => {
          try {
            window.FB.login(function (response) {
              if (response && response.authResponse) {
                // User approved Meta login: fetch real Facebook profile
                window.FB.api('/me', { fields: 'id,name' }, async function (profile) {
                  if (profile && (profile.id || profile.name)) {
                    const fbProfile = {
                      uid: profile.id || response.authResponse.userID || ('FB-' + Date.now()),
                      provider: 'facebook',
                      name: profile.name || 'Facebook User',
                      email: profile.email || '',
                      phone: ''
                    };
                    if (typeof completeSocialLogin === 'function') {
                      await completeSocialLogin(fbProfile);
                    }
                    resolve(fbProfile);
                  } else {
                    resolve(null);
                  }
                });
              } else {
                console.log('[Meta SDK] Facebook login window closed or cancelled.');
                resolve(null);
              }
            }, { scope: 'public_profile', return_scopes: true });
          } catch (loginErr) {
            console.error('[Meta SDK] FB.login error:', loginErr);
            resolve(null);
          }
        });
      } else {
        // Fallback: Launch the real Meta Facebook OAuth dialog popup & listen for #access_token callback
        const redirectUri = window.location.origin + window.location.pathname;
        const fbAuthUrl = `https://www.facebook.com/v20.0/dialog/oauth?client_id=${META_APP_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=public_profile`;
        const popup = openOAuthPopup(fbAuthUrl, 'FacebookLogin', 600, 650);
        if (!popup) {
          throw new Error('Facebook Login popup was blocked by your browser. Please allow popups for this site.');
        }

        await new Promise((resolve) => {
          const onMessage = async (event) => {
            if (event.origin !== window.location.origin) return;
            if (!event.data || event.data.type !== 'mpr-fb-oauth') return;
            window.removeEventListener('message', onMessage);
            clearInterval(closedCheck);
            if (event.data.profile && typeof completeSocialLogin === 'function') {
              await completeSocialLogin(event.data.profile);
            }
            resolve(event.data.profile || null);
          };
          window.addEventListener('message', onMessage);

          const closedCheck = setInterval(() => {
            if (popup.closed) {
              clearInterval(closedCheck);
              window.removeEventListener('message', onMessage);
              resolve(null);
            }
          }, 500);
        });
      }

    } else {
      throw new Error(`Unsupported social provider: ${providerName}`);
    }

  } catch (error) {
    console.warn('[Social Auth] Notice:', error);
    if (error && error.code) {
      if (error.code === 'auth/popup-closed-by-user') {
        console.log('[Google Auth] Sign-in window closed by user.');
        return;
      }
      if (error.code === 'auth/cancelled-popup-request') {
        return;
      }
      if (error.code === 'auth/unauthorized-domain') {
        if (typeof setAuthFeedback === 'function') {
          setAuthFeedback(`Current domain (${window.location.origin}) is not authorized in Firebase Console. Please add it under Authentication → Settings → Authorized domains.`, true);
        }
        return;
      }
    }
    if (error && error.message && !error.message.includes('closed') && !error.message.includes('cancelled')) {
      if (typeof setAuthFeedback === 'function') {
        setAuthFeedback(error.message, true);
      }
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.style.opacity = '1';
      btn.innerHTML = originalHtml;
    }
  }
}

// Handle Google & Facebook OAuth popup/redirect callback (#access_token=...)
(function handleSocialOAuthHashCallback() {
  if (typeof window === 'undefined' || !window.location || !window.location.hash) return;
  if (!window.location.hash.includes('access_token=')) return;

  const hashParams = new URLSearchParams(window.location.hash.substring(1));
  const accessToken = hashParams.get('access_token');
  const state = hashParams.get('state') || '';
  if (!accessToken) return;

  if (state === 'mpr_google') {
    fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` }
    })
      .then(res => res.json())
      .then(async (userInfo) => {
        if (!userInfo || (!userInfo.sub && !userInfo.email)) return;
        const googleProfile = {
          uid: userInfo.sub || ('G-' + Date.now()),
          provider: 'google',
          name: userInfo.name || (userInfo.email ? userInfo.email.split('@')[0] : 'Google User'),
          email: userInfo.email || '',
          phone: ''
        };
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage({ type: 'mpr-google-oauth', profile: googleProfile }, window.location.origin);
          window.close();
        } else {
          if (window.history && window.history.replaceState) {
            window.history.replaceState(null, document.title, window.location.pathname + window.location.search);
          }
          if (typeof completeSocialLogin === 'function') {
            await completeSocialLogin(googleProfile);
          }
        }
      })
      .catch(err => console.warn('[Google OAuth Callback] Notice:', err));
    return;
  }

  fetch(`https://graph.facebook.com/v20.0/me?fields=id,name&access_token=${encodeURIComponent(accessToken)}`)
    .then(res => res.json())
    .then(async (profile) => {
      if (!profile || (!profile.id && !profile.name)) return;
      const fbProfile = {
        uid: profile.id || ('FB-' + Date.now()),
        provider: 'facebook',
        name: profile.name || 'Facebook User',
        email: profile.email || '',
        phone: ''
      };
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage({ type: 'mpr-fb-oauth', profile: fbProfile }, window.location.origin);
        window.close();
      } else {
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, document.title, window.location.pathname + window.location.search);
        }
        if (typeof completeSocialLogin === 'function') {
          await completeSocialLogin(fbProfile);
        }
      }
    })
    .catch(err => console.warn('[Meta OAuth Callback] Notice:', err));
})();

window.startSocialLogin = startSocialLogin;