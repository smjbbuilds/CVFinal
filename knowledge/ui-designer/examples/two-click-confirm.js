// Destructive action without a blocking confirm() dialog.
let armed = false, timer;
button.onclick = () => {
  if (!armed) { armed = true; button.textContent = 'Click again to erase everything';
    timer = setTimeout(() => { armed = false; button.textContent = 'Reset app data'; }, 4000); return; }
  clearTimeout(timer); armed = false; button.textContent = 'Reset app data'; doReset();
};
