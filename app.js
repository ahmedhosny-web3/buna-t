const goalsData = {
  speed: {
    title: 'واجهة تضع الأولويات في المقدمة',
    desc: 'تجربة خالية من التعقيد تتيح لك الوصول المباشر لما تحتاجه بأقل جهد وأعلى استجابة.'
  },
  organize: {
    title: 'هيكلية واضحة لإدارة التفاصيل',
    desc: 'أدوات متناسقة تمنحك رؤية شاملة وتساعدك على ترتيب خطواتك بمرونة تامة.'
  },
  launch: {
    title: 'بنية قابلة للتوسع تواكب احتياجاتك',
    desc: 'حلول مصممة لتعمل بكفاءة عالية وتمنحك تجربة مستقرة في كل مرحلة.'
  }
};

const goalButtons = document.querySelectorAll('.goal-btn');
const goalTitle = document.getElementById('goalTitle');
const goalDesc = document.getElementById('goalDesc');

goalButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    goalButtons.forEach((b) => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });

    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');

    const selected = goalsData[btn.dataset.goal];
    if (selected) {
      goalTitle.textContent = selected.title;
      goalDesc.textContent = selected.desc;
    }
  });
});

const form = document.getElementById('waitlistForm');
const emailInput = document.getElementById('emailInput');
const feedbackMsg = document.getElementById('feedbackMsg');

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = emailInput.value.trim();
  if (!email) return;

  feedbackMsg.textContent = `تم استلام طلبك بنجاح عبر (${email}). سنتواصل معك قريباً.`;
  emailInput.value = '';
});
