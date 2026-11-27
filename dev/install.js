const install = document.querySelector('#install');
const status = document.querySelector('#status');

install.addEventListener('click', async () => {
  if (location.protocol !== 'http:' || location.hostname !== '127.0.0.1') {
    status.textContent = 'Open this page on 127.0.0.1.';
    return;
  }
  const provider = window.ethereum;
  if (typeof provider?.request !== 'function') {
    status.textContent = 'Open this page in the isolated profile with MetaMask Flask enabled.';
    return;
  }

  install.disabled = true;
  status.textContent = 'Check MetaMask Flask for the installation prompt.';
  try {
    const snapId = `local:${location.origin}`;
    const result = await provider.request({ method: 'wallet_requestSnaps', params: { [snapId]: {} } });
    status.textContent = result?.[snapId]?.enabled && !result[snapId].blocked
      ? 'Installed. Open the Flask send field to test name lookup.'
      : 'Flask did not report an enabled Snap.';
  } catch {
    status.textContent = 'Installation did not complete. Check the Flask prompt and extension console.';
  } finally {
    install.disabled = false;
  }
});
