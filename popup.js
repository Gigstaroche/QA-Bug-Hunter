// QA Bug Hunter - Popup script
document.addEventListener('DOMContentLoaded', () => {
  const toggles = {
    checkMath: document.getElementById('toggleMath'),
    checkContent: document.getElementById('toggleContent'),
    checkMedia: document.getElementById('toggleMedia'),
    highContrast: document.getElementById('toggleContrast')
  };

  // Load saved settings
  // Use chrome.storage.local (always available with the "storage" permission)
  chrome.storage.local.get(['checkMath', 'checkContent', 'checkMedia', 'highContrast'], (res) => {
    if (res.checkMath !== undefined && toggles.checkMath) toggles.checkMath.checked = res.checkMath;
    if (res.checkContent !== undefined && toggles.checkContent) toggles.checkContent.checked = res.checkContent;
    if (res.checkMedia !== undefined && toggles.checkMedia) toggles.checkMedia.checked = res.checkMedia;
    if (res.highContrast !== undefined && toggles.highContrast) toggles.highContrast.checked = res.highContrast;
  });

  // Save changes
  Object.keys(toggles).forEach((key) => {
    if (toggles[key]) {
      toggles[key].addEventListener('change', () => {
        chrome.storage.local.set({ [key]: toggles[key].checked });
      });
    }
  });
});
