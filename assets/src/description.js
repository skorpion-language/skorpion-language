document.addEventListener('DOMContentLoaded', () => {
    const tooltip = document.getElementById('rm-placeholder');
    if (!tooltip) return;

    if (tooltip.parentElement !== document.body) {
        document.body.appendChild(tooltip);
    }

    const SHOW_DELAY = 500; 
    let showTimer = null;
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
        currentTarget = null;
        tooltip.classList.remove('is-visible');
        tooltip.setAttribute('aria-hidden', 'true');
    }

    function positionNearMouse() {
        // Сбрасываем позицию для замера размеров
        tooltip.style.left = '0px';
        tooltip.style.top = '0px';

        const rect = tooltip.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const OFFSET = 14;
        const EDGE = 8;

        let left = mouseX + OFFSET;
        let top  = mouseY + OFFSET;

        // Если не влезает справа — кидаем влево от курсора
        if (left + rect.width + EDGE > vw) {
            left = mouseX - rect.width - OFFSET;
        }
        // Если не влезает снизу — кидаем вверх от курсора
        if (top + rect.height + EDGE > vh) {
            top = mouseY - rect.height - OFFSET;
        }
        // Защита от вылезания за левый/верхний край
        if (left < EDGE) left = EDGE;
        if (top  < EDGE) top  = EDGE;

        tooltip.style.left = left + 'px';
        tooltip.style.top  = top  + 'px';
    }

    // Делегирование на весь документ
    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        
        // Если тултип открыт, но курсор ушел с элемента и не на тултипе — прячем
        if (tooltip.classList.contains('is-visible')) {
            const el = e.target.closest('[data-description]');
            if (!el && !tooltip.contains(e.target)) {
                hide();
            }
        }
    });

    document.addEventListener('mouseover', (e) => {
        const el = e.target.closest('[data-description]');
        
        if (el && el !== currentTarget) {
            clearTimeout(showTimer);
            currentTarget = el;
            
            // Запоминаем координаты мыши в момент наведения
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
            // Не прячем, если перешли на сам тултип
            if (e.relatedTarget === tooltip || (e.relatedTarget && tooltip.contains(e.relatedTarget))) {
                return;
            }
            hide();
        }
    });

    // Мышь на тултипе — держим открытым
    tooltip.addEventListener('mouseenter', () => {
        clearTimeout(showTimer);
    });

    // Скролл — прячем
    window.addEventListener('scroll', () => {
        if (tooltip.classList.contains('is-visible')) hide();
    }, { passive: true });
});