import {test, expect} from '@playwright/test';

// Browser tests are entirely offline. They exercise the demo engine and layout,
// not Supabase credentials, production RLS, or a hosted AI provider.
test.beforeEach(async ({page}) => {
 await page.route('https://esm.sh/**', route => route.abort());
});

test('demo Jarvis refuses unauthenticated internal access',async({page})=>{
 await page.goto('/ai-core/demo.html');
 await page.locator('#internalMessage').fill('Bonjour Jarvis');
 await page.locator('#askInternal').click();
 await expect(page.locator('#internalResponse')).toContainText('session interne est nécessaire');
});

test('demo Jarvis produces a response only after simulated session',async({page})=>{
 await page.goto('/ai-core/demo.html');
 await page.locator('#session').check();
 await page.locator('#internalMessage').fill('Bonjour');
 await page.locator('#askInternal').click();
 await expect(page.locator('#internalResponse')).toContainText('mode de démonstration hors ligne');
 await expect(page.locator('#internalResponse')).toContainText('Action extérieure effectuée : non');
});

test('public chatbot cannot use internal prospect analysis',async({page})=>{
 await page.goto('/ai-core/demo.html');
 await page.locator('#publicAction').selectOption('review_lead');
 await page.locator('#publicMessage').fill('Analyse le prospect');
 await page.locator('#askPublic').click();
 await expect(page.locator('#publicResponse')).toContainText('réservée à l’entreprise');
});

test('lead capture requires explicit demonstration consent',async({page})=>{
 await page.goto('/ai-core/demo.html');
 await page.locator('#publicAction').selectOption('capture_lead');
 await page.locator('#publicMessage').fill('Je veux laisser mes coordonnées');
 await page.locator('#askPublic').click();
 await expect(page.locator('#publicResponse')).toContainText('Une validation est nécessaire');
 await page.locator('#consent').check();
 await page.locator('#askPublic').click();
 await expect(page.locator('#publicResponse')).toContainText('Aucune donnée enregistrée');
});

test('empty message is rejected and chatbot button remains functional',async({page})=>{
 await page.goto('/ai-core/demo.html');
 await page.locator('#publicMessage').fill(' ');
 await page.locator('#askPublic').click();
 await expect(page.locator('#publicResponse')).toContainText('Écrivez un message valide');
 await page.locator('#publicMessage').fill('Bonjour');
 await page.locator('#askPublic').click();
 await expect(page.locator('#publicResponse')).toContainText('assistant de démonstration');
});

test('development dashboard navigation points to real source pages',async({page})=>{
 await page.goto('/ai-core/dashboard.html');
 await expect(page.getByRole('heading',{name:'Tableau de bord entreprise'})).toBeVisible();
 await page.getByRole('link',{name:'Créer une entreprise'}).click();
 await expect(page).toHaveURL(/\/ai-core\/company-onboarding\.html$/);
 await expect(page.getByRole('heading',{name:'Créer votre espace entreprise'})).toBeVisible();
 await page.getByRole('link',{name:'Retour au laboratoire Jarvis'}).click();
 await expect(page).toHaveURL(/\/ai-core\/connected-lab\.html$/);
 await expect(page.getByRole('heading',{name:'Jarvis \+ Chatbot'})).toBeVisible();
});

test('dashboard does not expose business actions without a session',async({page})=>{
 await page.goto('/ai-core/dashboard.html');
 await expect(page.locator('#leadsButton')).toBeDisabled();
 await expect(page.locator('#jarvisButton')).toBeDisabled();
 await expect(page.locator('#companies')).toBeDisabled();
});

test('pages have no horizontal overflow on desktop or emulated Android',async({page})=>{
 for(const path of ['/ai-core/demo.html','/ai-core/dashboard.html','/ai-core/company-onboarding.html']){
  await page.goto(path);
  const horizontalOverflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2);
  expect(horizontalOverflow,`Horizontal overflow: ${path}`).toBe(false);
 }
});
