const project = PROJECTS[document.body.dataset.project];
if (project.images) addGallery(document.querySelector('#captures'), project, document);

const copyLink = document.querySelector('#copy-link');
copyLink.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    copyLink.textContent = 'Link copied';
    setTimeout(() => { copyLink.textContent = 'Copy link'; }, 1800);
  } catch {
    window.prompt('Project URL', location.href);
  }
});
