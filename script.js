/**
 * Netflix Login & Sign Up Page Logic
 * Features:
 * - Bilingual translation (English & Hindi)
 * - Sign In / Sign Up tab switching
 * - Floating label & autofill management
 * - Show/Hide password toggle
 * - Dynamic password strength meter
 * - Constraint validation & ARIA sync
 * - Interactive reset password modal
 * - Simulated submission flow with loading states & toast feedback
 */

// ==========================================================================
// Translation Dictionary (English / Hindi)
// ==========================================================================
const i18nData = {
  en: {
    tabSignIn: "Sign In",
    tabSignUp: "Sign Up",
    signInTitle: "Sign In",
    signUpTitle: "Create Account",
    signUpSubtitle: "Unlimited movies, TV shows and more. Cancel anytime.",
    emailOrPhone: "Email or mobile number",
    password: "Password",
    createPassword: "Create Password",
    fullName: "Full Name",
    emailAddress: "Email address",
    show: "SHOW",
    hide: "HIDE",
    signInBtn: "Sign In",
    or: "OR",
    useSignInCode: "Use a Sign-In Code",
    rememberMe: "Remember me",
    forgotPassword: "Forgot password?",
    newToNetflix: "New to Netflix?",
    signUpNow: "Sign up now.",
    alreadyHaveAccount: "Already have an account?",
    signInNow: "Sign in now.",
    getStarted: "Get Started >",
    specialOffers: "Please do not email me Netflix special offers.",
    termsNotice: "By clicking \"Get Started\", you agree to our Terms of Use and Privacy Statement.",
    validEmailRequired: "Please enter a valid email or phone number.",
    validEmailOnly: "Please enter a valid email address.",
    nameRequired: "Please enter your full name.",
    passwordLengthError: "Your password must contain between 4 and 60 characters.",
    pwdLengthErrorSignUp: "Password must be at least 6 characters.",
    pwdMinLength: "Minimum 6 characters",
    pwdWeak: "Weak password",
    pwdMedium: "Fair password",
    pwdStrong: "Strong password",
    recaptchaIntro: "This page is protected by Google reCAPTCHA to ensure you're not a bot.",
    learnMore: "Learn more.",
    recaptchaFullText: "The information collected by Google reCAPTCHA is subject to the Google Privacy Policy and Terms of Service, and is used for providing, maintaining, and improving the reCAPTCHA service and for general security purposes (it is not used for personalized advertising by Google).",
    forgotPasswordTitle: "Forgot Password or Email?",
    forgotPasswordDesc: "How would you like to reset your password?",
    resetViaEmail: "Email",
    resetViaSms: "Text Message (SMS)",
    emailMe: "Email Me",
    textMe: "Text Me",
    cancel: "Cancel",
    questionsCall: "Questions? Call",
    faq: "FAQ",
    helpCenter: "Help Centre",
    termsOfUse: "Terms of Use",
    privacy: "Privacy",
    cookiePreferences: "Cookie Preferences",
    corporateInfo: "Corporate Information",
    toastSignInSuccess: "Signed in successfully! Welcome to Netflix.",
    toastSignUpSuccess: "Account created! Welcome to Netflix.",
    toastCodeSent: "Sign-In Code has been sent to your registered contact.",
    toastResetSent: "Password reset instructions sent!"
  },
  hi: {
    tabSignIn: "साइन इन करें",
    tabSignUp: "साइन अप करें",
    signInTitle: "साइन इन करें",
    signUpTitle: "नया खाता बनाएं",
    signUpSubtitle: "अनलिमिटेड फिल्में, टीवी शो और बहुत कुछ। कभी भी कैंसिल करें।",
    emailOrPhone: "ईमेल या मोबाइल नंबर",
    password: "पासवर्ड",
    createPassword: "नया पासवर्ड बनाएं",
    fullName: "पूरा नाम",
    emailAddress: "ईमेल पता",
    show: "दिखाएं",
    hide: "छिपाएं",
    signInBtn: "साइन इन करें",
    or: "या",
    useSignInCode: "साइन-इन कोड इस्तेमाल करें",
    rememberMe: "मुझे याद रखें",
    forgotPassword: "पासवर्ड भूल गए?",
    newToNetflix: "Netflix पर पहली बार आए हैं?",
    signUpNow: "अभी साइन अप करें।",
    alreadyHaveAccount: "क्या आपका पहले से खाता है?",
    signInNow: "अभी साइन इन करें।",
    getStarted: "शुरू करें >",
    specialOffers: "कृपया मुझे Netflix के विशेष ऑफ़र ईमेल न करें।",
    termsNotice: "\"शुरू करें\" पर क्लिक करके, आप हमारी उपयोग की शर्तें और गोपनीयता नीति से सहमत होते हैं।",
    validEmailRequired: "कृपया एक मान्य ईमेल या फ़ोन नंबर दर्ज करें।",
    validEmailOnly: "कृपया एक मान्य ईमेल पता दर्ज करें।",
    nameRequired: "कृपया अपना पूरा नाम दर्ज करें।",
    passwordLengthError: "आपके पासवर्ड में 4 से 60 वर्ण होने चाहिए।",
    pwdLengthErrorSignUp: "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।",
    pwdMinLength: "न्यूनतम 6 अक्षर",
    pwdWeak: "कमजोर पासवर्ड",
    pwdMedium: "मध्यम पासवर्ड",
    pwdStrong: "मजबूत पासवर्ड",
    recaptchaIntro: "यह पृष्ठ Google reCAPTCHA द्वारा सुरक्षित है ताकि यह सुनिश्चित हो सके कि आप बॉट नहीं हैं।",
    learnMore: "और जानें।",
    recaptchaFullText: "Google reCAPTCHA द्वारा एकत्रित जानकारी Google गोपनीयता नीति और सेवा की शर्तों के अधीन है, और इसका उपयोग reCAPTCHA सेवा प्रदान करने, बनाए रखने और सुरक्षा के लिए किया जाता है।",
    forgotPasswordTitle: "पासवर्ड या ईमेल भूल गए?",
    forgotPasswordDesc: "आप अपना पासवर्ड कैसे रीसेट करना चाहते हैं?",
    resetViaEmail: "ईमेल",
    resetViaSms: "टेक्स्ट मैसेज (SMS)",
    emailMe: "मुझे ईमेल भेजें",
    textMe: "मुझे SMS भेजें",
    cancel: "रद्द करें",
    questionsCall: "कोई सवाल है? कॉल करें",
    faq: "अक्सर पूछे जाने वाले सवाल",
    helpCenter: "सहायता केंद्र",
    termsOfUse: "उपयोग की शर्तें",
    privacy: "गोपनीयता",
    cookiePreferences: "कुकी प्राथमिकताएं",
    corporateInfo: "कॉर्पोरेट जानकारी",
    toastSignInSuccess: "सफलतापूर्वक साइन इन किया गया! Netflix में आपका स्वागत है।",
    toastSignUpSuccess: "खाता सफलतापूर्वक बन गया! Netflix में आपका स्वागत है।",
    toastCodeSent: "साइन-इन कोड आपके पंजीकृत संपर्क पर भेज दिया गया है।",
    toastResetSent: "पासवर्ड रीसेट निर्देश भेज दिए गए हैं!"
  }
};

let currentLang = 'en';

// ==========================================================================
// DOM Elements
// ==========================================================================
const tabSignIn = document.getElementById('tab-signin');
const tabSignUp = document.getElementById('tab-signup');
const tabIndicator = document.getElementById('tab-indicator');
const signinPanel = document.getElementById('signin-panel');
const signupPanel = document.getElementById('signup-panel');

const linkSwitchToSignUp = document.getElementById('link-switch-to-signup');
const linkSwitchToSignIn = document.getElementById('link-switch-to-signin');

const signinForm = document.getElementById('signin-form');
const signupForm = document.getElementById('signup-form');

const langSwitchHeader = document.getElementById('lang-switch');
const langSwitchFooter = document.getElementById('footer-lang-switch');

const btnRecaptchaMore = document.getElementById('btn-recaptcha-more');
const recaptchaDetails = document.getElementById('recaptcha-details');

const helpModal = document.getElementById('help-modal');
const linkForgotPwd = document.getElementById('link-forgot-pwd');
const modalClose = document.getElementById('modal-close');
const btnModalCancel = document.getElementById('btn-modal-cancel');
const btnSendReset = document.getElementById('btn-send-reset');
const modalResetInput = document.getElementById('modal-reset-input');

const toast = document.getElementById('toast-notification');
const toastTitle = document.getElementById('toast-title');
const toastMessage = document.getElementById('toast-message');
const toastClose = document.getElementById('toast-close');

const btnUseCode = document.getElementById('btn-use-code');

// ==========================================================================
// Language Switching System
// ==========================================================================
function updateLanguage(lang) {
  currentLang = lang;
  document.documentElement.lang = lang;
  langSwitchHeader.value = lang;
  langSwitchFooter.value = lang;

  const dictionary = i18nData[lang] || i18nData.en;

  // Translate all elements having data-i18n
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dictionary[key]) {
      el.textContent = dictionary[key];
    }
  });

  // Re-sync dynamic states (show/hide buttons, password strength text)
  document.querySelectorAll('.btn-toggle-password').forEach((btn) => {
    const targetId = btn.getAttribute('data-target');
    const input = document.getElementById(targetId);
    const span = btn.querySelector('.pwd-toggle-text');
    if (input && span) {
      span.textContent = input.type === 'text' ? dictionary.hide : dictionary.show;
    }
  });

  updatePasswordStrengthUI();
}

langSwitchHeader.addEventListener('change', (e) => updateLanguage(e.target.value));
langSwitchFooter.addEventListener('change', (e) => updateLanguage(e.target.value));

// ==========================================================================
// Tabs Switching (Sign In / Sign Up)
// ==========================================================================
function switchToSignIn() {
  tabSignIn.classList.add('active');
  tabSignIn.setAttribute('aria-selected', 'true');
  tabSignUp.classList.remove('active');
  tabSignUp.setAttribute('aria-selected', 'false');

  tabIndicator.classList.remove('signup-active');

  signinPanel.classList.add('active');
  signupPanel.classList.remove('active');

  // Focus the first input of the active form
  setTimeout(() => {
    document.getElementById('signin-identifier').focus();
  }, 100);
}

function switchToSignUp() {
  tabSignUp.classList.add('active');
  tabSignUp.setAttribute('aria-selected', 'true');
  tabSignIn.classList.remove('active');
  tabSignIn.setAttribute('aria-selected', 'false');

  tabIndicator.classList.add('signup-active');

  signupPanel.classList.add('active');
  signinPanel.classList.remove('active');

  // Focus the first input of the active form
  setTimeout(() => {
    document.getElementById('signup-name').focus();
  }, 100);
}

tabSignIn.addEventListener('click', switchToSignIn);
tabSignUp.addEventListener('click', switchToSignUp);
linkSwitchToSignUp.addEventListener('click', switchToSignUp);
linkSwitchToSignIn.addEventListener('click', switchToSignIn);

// ==========================================================================
// Floating Labels & Input Value Tracking
// ==========================================================================
const allInputs = document.querySelectorAll('.floating-input');

allInputs.forEach((input) => {
  const checkValue = () => {
    if (input.value && input.value.trim().length > 0) {
      input.classList.add('has-value');
    } else {
      input.classList.remove('has-value');
    }
  };

  input.addEventListener('input', checkValue);
  input.addEventListener('change', checkValue);
  input.addEventListener('blur', checkValue);

  // Check autofill on load
  setTimeout(checkValue, 100);
});

// Periodic autofill detector
setInterval(() => {
  allInputs.forEach((input) => {
    try {
      if (input.matches(':-webkit-autofill') || (input.value && input.value.length > 0)) {
        input.classList.add('has-value');
      }
    } catch (_) {}
  });
}, 500);

// ==========================================================================
// Password Show / Hide Toggle
// ==========================================================================
document.querySelectorAll('.btn-toggle-password').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetId = btn.getAttribute('data-target');
    const input = document.getElementById(targetId);
    const labelSpan = btn.querySelector('.pwd-toggle-text');
    const dict = i18nData[currentLang];

    if (!input) return;

    if (input.type === 'password') {
      input.type = 'text';
      labelSpan.textContent = dict.hide;
      btn.setAttribute('aria-label', 'Hide password');
    } else {
      input.type = 'password';
      labelSpan.textContent = dict.show;
      btn.setAttribute('aria-label', 'Show password');
    }
  });
});

// ==========================================================================
// Sign Up Password Strength Meter
// ==========================================================================
const signupPasswordInput = document.getElementById('signup-password');
const signupStrengthContainer = document.getElementById('signup-strength');
const strengthText = document.getElementById('strength-text');

let currentStrengthScore = 0;

function calculatePasswordStrength(pwd) {
  if (!pwd || pwd.length === 0) return 0;
  let score = 0;
  if (pwd.length >= 6) score++;
  if (pwd.length >= 10) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;

  if (score <= 1) return 1; // weak
  if (score <= 3) return 2; // medium
  return 3; // strong
}

function updatePasswordStrengthUI() {
  const dict = i18nData[currentLang];
  signupStrengthContainer.classList.remove('strength-weak', 'strength-medium', 'strength-strong');

  if (currentStrengthScore === 0) {
    strengthText.textContent = dict.pwdMinLength;
  } else if (currentStrengthScore === 1) {
    signupStrengthContainer.classList.add('strength-weak');
    strengthText.textContent = dict.pwdWeak;
  } else if (currentStrengthScore === 2) {
    signupStrengthContainer.classList.add('strength-medium');
    strengthText.textContent = dict.pwdMedium;
  } else {
    signupStrengthContainer.classList.add('strength-strong');
    strengthText.textContent = dict.pwdStrong;
  }
}

signupPasswordInput.addEventListener('input', () => {
  const val = signupPasswordInput.value;
  if (val.length > 0) {
    signupStrengthContainer.classList.add('visible');
    currentStrengthScore = calculatePasswordStrength(val);
  } else {
    signupStrengthContainer.classList.remove('visible');
    currentStrengthScore = 0;
  }
  updatePasswordStrengthUI();
});

// ==========================================================================
// Validation Helpers & Error Clearing
// ==========================================================================
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^[0-9+()-\s]{10,15}$/;

function setFieldError(inputEl, hasError) {
  const group = inputEl.closest('.form-group');
  if (!group) return;

  if (hasError) {
    group.classList.add('has-error');
    inputEl.setAttribute('aria-invalid', 'true');
  } else {
    group.classList.remove('has-error');
    inputEl.removeAttribute('aria-invalid');
  }
}

// Clear error state dynamically as soon as user types
allInputs.forEach((input) => {
  input.addEventListener('input', () => {
    if (input.closest('.form-group')?.classList.contains('has-error')) {
      setFieldError(input, false);
    }
  });
});

// ==========================================================================
// Sign In Form Submission
// ==========================================================================
signinForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const identifierInput = document.getElementById('signin-identifier');
  const passwordInput = document.getElementById('signin-password');
  const submitBtn = document.getElementById('btn-signin-submit');

  let isValid = true;

  // Validate Identifier (email or phone)
  const idVal = identifierInput.value.trim();
  if (!idVal || (!emailRegex.test(idVal) && !phoneRegex.test(idVal))) {
    setFieldError(identifierInput, true);
    isValid = false;
  } else {
    setFieldError(identifierInput, false);
  }

  // Validate Password (length 4 to 60)
  const pwdVal = passwordInput.value;
  if (!pwdVal || pwdVal.length < 4 || pwdVal.length > 60) {
    setFieldError(passwordInput, true);
    isValid = false;
  } else {
    setFieldError(passwordInput, false);
  }

  if (!isValid) return;

  submitBtn.classList.add('loading');
  fetch('http://localhost:4000/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email: idVal, password: pwdVal })
  })
    .then(async (res) => {
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Invalid email or password.');
      }
      showToast(i18nData[currentLang].toastSignInSuccess, 'success');
      setTimeout(() => {
        window.location.href = 'http://localhost:3000/home';
      }, 800);
    })
    .catch((err) => {
      showToast(err.message || 'Login failed.', 'error');
    })
    .finally(() => {
      submitBtn.classList.remove('loading');
    });
});

// ==========================================================================
// Sign Up Form Submission
// ==========================================================================
signupForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const nameInput = document.getElementById('signup-name');
  const emailInput = document.getElementById('signup-email');
  const passwordInput = document.getElementById('signup-password');
  const submitBtn = document.getElementById('btn-signup-submit');

  let isValid = true;

  // Validate Full Name
  if (!nameInput.value.trim()) {
    setFieldError(nameInput, true);
    isValid = false;
  } else {
    setFieldError(nameInput, false);
  }

  // Validate Email
  const emailVal = emailInput.value.trim();
  if (!emailVal || !emailRegex.test(emailVal)) {
    setFieldError(emailInput, true);
    isValid = false;
  } else {
    setFieldError(emailInput, false);
  }

  // Validate Password (min 6 characters)
  const pwdVal = passwordInput.value;
  if (!pwdVal || pwdVal.length < 6) {
    setFieldError(passwordInput, true);
    isValid = false;
  } else {
    setFieldError(passwordInput, false);
  }

  if (!isValid) return;

  submitBtn.classList.add('loading');
  fetch('http://localhost:4000/api/v1/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ fullName: nameInput.value.trim(), email: emailVal, password: pwdVal })
  })
    .then(async (res) => {
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Registration failed.');
      }
      showToast(i18nData[currentLang].toastSignUpSuccess, 'success');
      setTimeout(() => {
        window.location.href = 'http://localhost:3000/home';
      }, 800);
    })
    .catch((err) => {
      showToast(err.message || 'Registration failed.', 'error');
    })
    .finally(() => {
      submitBtn.classList.remove('loading');
    });
});

// ==========================================================================
// "Use a Sign-In Code" Button Interaction
// ==========================================================================
btnUseCode.addEventListener('click', () => {
  showToast(i18nData[currentLang].toastCodeSent, 'info');
});

// ==========================================================================
// reCAPTCHA "Learn more" Collapsible Details
// ==========================================================================
btnRecaptchaMore.addEventListener('click', () => {
  const isHidden = recaptchaDetails.classList.contains('hidden');
  if (isHidden) {
    recaptchaDetails.classList.remove('hidden');
    btnRecaptchaMore.setAttribute('aria-expanded', 'true');
    btnRecaptchaMore.style.display = 'none'; // Netflix hides the button once expanded
  }
});

// ==========================================================================
// Forgot Password / Help Modal
// ==========================================================================
function openModal() {
  helpModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  modalResetInput.focus();
}

function closeModal() {
  helpModal.classList.add('hidden');
  document.body.style.overflow = '';
}

linkForgotPwd.addEventListener('click', (e) => {
  e.preventDefault();
  openModal();
});

modalClose.addEventListener('click', closeModal);
btnModalCancel.addEventListener('click', closeModal);

helpModal.addEventListener('click', (e) => {
  if (e.target === helpModal) closeModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !helpModal.classList.contains('hidden')) {
    closeModal();
  }
});

// Reset Radio Method toggle (Email vs SMS)
document.querySelectorAll('input[name="resetMethod"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    const dict = i18nData[currentLang];
    if (radio.value === 'sms') {
      modalResetInput.placeholder = '+91 98765 43210';
      btnSendReset.textContent = dict.textMe;
    } else {
      modalResetInput.placeholder = 'name@example.com';
      btnSendReset.textContent = dict.emailMe;
    }
  });
});

btnSendReset.addEventListener('click', () => {
  closeModal();
  showToast(i18nData[currentLang].toastResetSent, 'success');
});

// ==========================================================================
// Toast Notification System
// ==========================================================================
let toastTimer = null;

function showToast(message, type = 'success') {
  clearTimeout(toastTimer);

  toastTitle.textContent = type === 'success' ? 'Success' : 'Notification';
  toastMessage.textContent = message;

  if (type === 'success') {
    toast.classList.add('success');
    document.getElementById('toast-icon').textContent = '✓';
  } else {
    toast.classList.remove('success');
    document.getElementById('toast-icon').textContent = 'i';
  }

  toast.classList.add('show');

  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 4500);
}

toastClose.addEventListener('click', () => {
  toast.classList.remove('show');
});

// ==========================================================================
// Bioluminescent Luminous Liquid Simulation Engine
// ==========================================================================
function initLuminousLiquidEngine() {
  const canvas = document.getElementById('liquid-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let isMouseMoved = false;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.scale(dpr, dpr);
    if (!isMouseMoved) {
      mouse.x = width / 2;
      mouse.y = height / 2;
      mouse.targetX = width / 2;
      mouse.targetY = height / 2;
    }
  }

  window.addEventListener('resize', resize);
  resize();

  window.addEventListener('mousemove', (e) => {
    isMouseMoved = true;
    mouse.targetX = e.clientX;
    mouse.targetY = e.clientY;
  });

  // Viscous fluid droplets & bioluminescent embers
  const droplets = [];
  const dropletCount = 28;
  for (let i = 0; i < dropletCount; i++) {
    droplets.push({
      x: Math.random() * width,
      y: Math.random() * height,
      baseRadius: Math.random() * 2.8 + 1.2,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      hue: 195 + Math.random() * 35,
      alpha: Math.random() * 0.5 + 0.25,
      pulseSpeed: Math.random() * 0.03 + 0.01,
      angle: Math.random() * Math.PI * 2
    });
  }

  // Multi-harmonic Liquid Ring Renderer
  let time = 0;

  function drawLiquidRing(centerX, centerY, baseRadius, timeOffset, primaryColor, secondaryColor, harmonics, alpha) {
    const segments = 64;
    const points = [];

    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      
      let displacement = 0;
      for (let h = 0; h < harmonics.length; h++) {
        const item = harmonics[h];
        displacement += Math.sin(angle * item.freq + time * item.speed + item.phase + timeOffset) * item.amp;
        displacement += Math.cos(angle * (item.freq * 0.8) - time * (item.speed * 0.7)) * (item.amp * 0.6);
      }

      // Responsive liquid pull toward mouse
      const px = centerX + Math.cos(angle) * (baseRadius + displacement);
      const py = centerY + Math.sin(angle) * (baseRadius + displacement);
      const dx = px - mouse.x;
      const dy = py - mouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const mouseInfluence = Math.max(0, 1 - dist / 340) * 26;
      
      const r = baseRadius + displacement + Math.sin(dist * 0.04 - time * 2) * mouseInfluence;
      const x = centerX + Math.cos(angle) * r;
      const y = centerY + Math.sin(angle) * r;
      points.push({ x, y });
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    for (let i = 0; i < points.length - 1; i++) {
      const xc = (points[i].x + points[i + 1].x) / 2;
      const yc = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
    }
    ctx.closePath();

    // Radiant liquid gradient
    const grad = ctx.createRadialGradient(
      centerX + Math.sin(time * 0.4) * 25,
      centerY + Math.cos(time * 0.4) * 25,
      baseRadius * 0.35,
      centerX,
      centerY,
      baseRadius * 1.35
    );
    grad.addColorStop(0, 'rgba(2, 4, 10, 0)');
    grad.addColorStop(0.42, 'rgba(2, 4, 10, 0)');
    grad.addColorStop(0.65, primaryColor);
    grad.addColorStop(0.82, secondaryColor);
    grad.addColorStop(1, 'rgba(2, 4, 10, 0)');

    ctx.fillStyle = grad;
    ctx.globalAlpha = alpha;
    ctx.fill();

    // Specular liquid crest stroke
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = secondaryColor;
    ctx.shadowColor = secondaryColor;
    ctx.shadowBlur = 16;
    ctx.stroke();

    ctx.restore();
  }

  function render() {
    time += 0.016;

    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;

    ctx.clearRect(0, 0, width, height);

    const centerX = width / 2 + (mouse.x - width / 2) * 0.035;
    const centerY = height / 2 + (mouse.y - height / 2) * 0.035;
    const baseR = Math.min(width, height) * 0.34;

    // Layer 1: Deep Indigo Viscous Swell
    drawLiquidRing(
      centerX, centerY, baseR * 1.15, 0,
      'rgba(29, 78, 216, 0.45)',
      'rgba(37, 99, 235, 0.72)',
      [
        { freq: 2, amp: 26, speed: 0.8, phase: 0 },
        { freq: 4, amp: 16, speed: 1.2, phase: 1.2 },
        { freq: 7, amp: 8, speed: 1.8, phase: 2.5 }
      ],
      0.82
    );

    // Layer 2: Main Radiant Cobalt Liquid Ring
    drawLiquidRing(
      centerX, centerY, baseR, Math.PI * 0.4,
      'rgba(37, 99, 235, 0.78)',
      'rgba(56, 189, 248, 0.95)',
      [
        { freq: 3, amp: 22, speed: 1.1, phase: 0.8 },
        { freq: 5, amp: 14, speed: 1.5, phase: 1.9 },
        { freq: 8, amp: 6, speed: 2.2, phase: 3.1 }
      ],
      0.95
    );

    // Layer 3: Inner Fluid Crest (Luminous Cyan Surface Tension)
    drawLiquidRing(
      centerX, centerY, baseR * 0.82, Math.PI * 0.8,
      'rgba(14, 165, 233, 0.35)',
      'rgba(186, 230, 253, 0.88)',
      [
        { freq: 4, amp: 16, speed: 1.3, phase: 1.5 },
        { freq: 6, amp: 10, speed: 1.7, phase: 2.7 }
      ],
      0.72
    );

    // Render floating bioluminescent liquid droplets
    ctx.save();
    for (let i = 0; i < droplets.length; i++) {
      const d = droplets[i];
      d.x += d.vx;
      d.y += d.vy;
      d.angle += d.pulseSpeed;

      if (d.x < 0) d.x = width;
      if (d.x > width) d.x = 0;
      if (d.y < 0) d.y = height;
      if (d.y > height) d.y = 0;

      const currentR = d.baseRadius + Math.sin(d.angle) * 0.9;
      const currentAlpha = d.alpha * (0.7 + Math.sin(d.angle * 1.5) * 0.3);

      ctx.beginPath();
      ctx.arc(d.x, d.y, currentR, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${d.hue}, 92%, 65%, ${currentAlpha})`;
      ctx.shadowColor = `hsla(${d.hue}, 92%, 65%, 0.8)`;
      ctx.shadowBlur = 10;
      ctx.fill();
    }
    ctx.restore();

    requestAnimationFrame(render);
  }

  render();
}

// Initialize on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  updateLanguage('en');
  initLuminousLiquidEngine();
});

