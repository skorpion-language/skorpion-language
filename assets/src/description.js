document.addEventListener('DOMContentLoaded', () => {
    const tooltip = document.getElementById('rm-placeholder');
    if (!tooltip) return;

    if (tooltip.parentElement !== document.body) {
        document.body.appendChild(tooltip);
    }

    const SHOW_DELAY = 500;
    const HIDE_DELAY = 150; // 0.3с задержка перед скрытием
    let showTimer = null;
    let hideTimer = null;   // <--- Новый таймер для скрытия
    let currentTarget = null;
    let mouseX = 0, mouseY = 0;

    function showFor(el) {
        const desc = el.getAttribute('data-description');
        if (!desc) return;

        tooltip.innerHTML = desc;
        tooltip.classList.remove('mut');
        tooltip.classList.add('is-visible');
        tooltip.setAttribute('aria-hidden', 'false');
        
        positionNearMouse();
    }

    function hide() {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
        currentTarget = null;
        tooltip.classList.remove('is-visible');
        tooltip.setAttribute('aria-hidden', 'true');
    }

    // <--- Вынесли логику скрытия с задержкой в отдельную функцию
    function scheduleHide() {
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
            hide();
        }, HIDE_DELAY);
    }

    function positionNearMouse() {
        tooltip.style.left = '0px';
        tooltip.style.top = '0px';

        const rect = tooltip.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const OFFSET = 14;
        const EDGE = 8;

        let left = mouseX + OFFSET;
        let top  = mouseY + OFFSET;

        if (left + rect.width + EDGE > vw) {
            left = mouseX - rect.width - OFFSET;
        }
        if (top + rect.height + EDGE > vh) {
            top = mouseY - rect.height - OFFSET;
        }
        if (left < EDGE) left = EDGE;
        if (top  < EDGE) top  = EDGE;

        tooltip.style.left = left + 'px';
        tooltip.style.top  = top  + 'px';
    }

    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        
        if (tooltip.classList.contains('is-visible')) {
            const el = e.target.closest('[data-description]');
            if (!el && !tooltip.contains(e.target)) {
                scheduleHide(); // <--- Теперь скрываем с задержкой
            }
        }
    });

    document.addEventListener('mouseover', (e) => {
        const el = e.target.closest('[data-description]');
        
        if (el && el !== currentTarget) {
            clearTimeout(showTimer);
            clearTimeout(hideTimer); // <--- Отменяем скрытие, если вернулись на цель
            currentTarget = el;
            
            mouseX = e.clientX;
            mouseY = e.clientY;

            showTimer = setTimeout(() => {
                if (currentTarget === el) showFor(el);
            }, SHOW_DELAY);
        }
    });

    document.addEventListener('mouseout', (e) => {
        const el = e.target.closest('[data-description]');
        if (el && el === currentTarget) {
            if (e.relatedTarget === tooltip || (e.relatedTarget && tooltip.contains(e.relatedTarget))) {
                return;
            }
            scheduleHide(); // <--- Вместо hide() используем таймер
        }
    });

    tooltip.addEventListener('mouseenter', () => {
        clearTimeout(showTimer);
        clearTimeout(hideTimer); // <--- Если навели на тултип, отменяем скрытие
    });

    // Если ушли с тултипа — планируем скрытие (если ушли не на таргет)
    tooltip.addEventListener('mouseleave', (e) => {
        if (!e.relatedTarget || !e.relatedTarget.closest('[data-description]')) {
            scheduleHide();
        }
    });

    window.addEventListener('scroll', () => {
        if (tooltip.classList.contains('is-visible')) hide();
    }, { passive: true });
});