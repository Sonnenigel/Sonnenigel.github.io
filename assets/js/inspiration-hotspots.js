
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tt-inspiration-card').forEach((card) => {
    const scene = card.querySelector('.tt-hotspot-scene');
    const detail = card.querySelector('.tt-hotspot-detail');
    const allButtons = [...card.querySelectorAll('.tt-hotspot')];
    if (!scene || !detail || !allButtons.length) return;

    scene.appendChild(detail);
    detail.setAttribute('role', 'dialog');
    detail.setAttribute('aria-label', 'Карточка товара');
    detail.setAttribute('aria-hidden', 'true');
    detail.hidden = true;

    const supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const buttons = allButtons.filter((button) =>
      button.dataset.productHref && button.dataset.productName && button.dataset.productImage
    );
    allButtons.filter((button) => !buttons.includes(button)).forEach((button) => {
      button.disabled = true;
      button.setAttribute('aria-disabled', 'true');
      button.setAttribute('title', 'Карточка товара появится после добавления подтверждённого фото');
      button.classList.add('tt-hotspot--inactive');
    });

    let closeTimer = null;
    let activeButton = null;
    let suppressFocusOpen = false;

    const cancelClose = () => {
      if (closeTimer !== null) window.clearTimeout(closeTimer);
      closeTimer = null;
    };

    const close = ({ restoreFocus = false } = {}) => {
      cancelClose();
      const previous = activeButton;
      activeButton = null;
      detail.hidden = true;
      detail.setAttribute('aria-hidden', 'true');
      detail.replaceChildren();
      detail.style.left = '';
      detail.style.top = '';
      buttons.forEach((button) => button.setAttribute('aria-expanded', 'false'));
      if (restoreFocus && previous) {
        suppressFocusOpen = true;
        previous.focus({ preventScroll: true });
        suppressFocusOpen = false;
      }
    };

    const make = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    };

    const positionPanel = (button) => {
      const sceneRect = scene.getBoundingClientRect();
      const buttonRect = button.getBoundingClientRect();
      const panelWidth = Math.min(detail.offsetWidth || 286, scene.clientWidth - 16);
      const panelHeight = detail.offsetHeight || 104;
      const pointX = buttonRect.left - sceneRect.left + buttonRect.width / 2;
      const pointY = buttonRect.top - sceneRect.top + buttonRect.height / 2;
      const margin = 8;
      let left = pointX > scene.clientWidth * .52 ? pointX - panelWidth - 10 : pointX + 10;
      let top = pointY > scene.clientHeight * .55 ? pointY - panelHeight - 10 : pointY + 10;
      left = Math.max(margin, Math.min(scene.clientWidth - panelWidth - margin, left));
      top = Math.max(margin, Math.min(scene.clientHeight - panelHeight - margin, top));
      detail.style.left = `${left}px`;
      detail.style.top = `${top}px`;
    };

    const open = (button) => {
      cancelClose();
      if (activeButton === button && !detail.hidden) return;
      close();
      activeButton = button;
      button.setAttribute('aria-expanded', 'true');

      const closeButton = make('button', 'tt-hotspot-detail__close', '×');
      closeButton.type = 'button';
      closeButton.setAttribute('aria-label', 'Закрыть карточку товара');
      closeButton.addEventListener('pointerdown', (event) => event.stopPropagation());
      closeButton.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        close({ restoreFocus: true });
      });

      const productLink = make('a', 'tt-hotspot-detail__product-card');
      productLink.href = button.dataset.productHref;
      productLink.setAttribute('aria-label', `Открыть товар: ${button.dataset.productName}`);
      const image = make('img', 'tt-hotspot-detail__product-image');
      image.src = button.dataset.productImage;
      image.alt = button.dataset.productName;
      image.loading = 'eager';
      image.decoding = 'async';
      const name = make(
  'strong',
  'tt-hotspot-detail__product-name',
  button.dataset.productName
);

const copy = make('span', 'tt-hotspot-detail__product-copy');
copy.append(name);

productLink.append(image, copy);
      detail.append(closeButton, productLink);

      detail.hidden = false;
      detail.setAttribute('aria-hidden', 'false');
      positionPanel(button);
    };

    const scheduleClose = () => {
      cancelClose();
      closeTimer = window.setTimeout(() => {
        const pointerInside = (activeButton && activeButton.matches(':hover')) || detail.matches(':hover');
        const focusInside = detail.contains(document.activeElement);
        if (!pointerInside && !focusInside) close();
      }, 650);
    };

    buttons.forEach((button) => {
      button.setAttribute('aria-expanded', 'false');
      button.addEventListener('pointerenter', () => {
        if (supportsHover) open(button);
      });
      button.addEventListener('pointerleave', () => {
        if (supportsHover) scheduleClose();
      });
      button.addEventListener('focus', () => {
        if (!suppressFocusOpen && button.matches(':focus-visible')) open(button);
      });
      button.addEventListener('blur', (event) => {
        if (!detail.contains(event.relatedTarget)) scheduleClose();
      });
      button.addEventListener('click', (event) => {
        if (supportsHover) return;
        event.preventDefault();
        if (activeButton !== button || detail.hidden) open(button);
        else close();
      });
    });

    detail.addEventListener('pointerenter', cancelClose);
    detail.addEventListener('pointerleave', () => {
      if (supportsHover) scheduleClose();
    });
    detail.addEventListener('focusin', cancelClose);
    detail.addEventListener('focusout', (event) => {
      if (!detail.contains(event.relatedTarget)) scheduleClose();
    });

    document.addEventListener('pointerdown', (event) => {
      if (!detail.hidden && !scene.contains(event.target)) close();
    }, true);

    window.addEventListener('resize', () => {
      if (activeButton && !detail.hidden) positionPanel(activeButton);
    }, { passive: true });

    scene.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !detail.hidden) {
        event.preventDefault();
        close({ restoreFocus: true });
      }
    });
  });
});
