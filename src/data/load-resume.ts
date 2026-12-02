import { getCollection } from 'astro:content';
import { createResumeViewModel } from './resume-data.mjs';
import { icons } from './site';

export async function loadResume() {
	const [
		profileEntries,
		sectionEntries,
		skillEntries,
		experienceEntries,
		educationEntries,
		projectEntries,
		personalLinkEntries,
		contactEntries,
		assetEntries,
	] = await Promise.all([
		getCollection('profile'),
		getCollection('sections'),
		getCollection('skills'),
		getCollection('experience'),
		getCollection('education'),
		getCollection('projects'),
		getCollection('personalLinks'),
		getCollection('contact'),
		getCollection('assets'),
	]);

	return createResumeViewModel(
		{
			profile: profileEntries.map((entry) => entry.data),
			sections: sectionEntries.map((entry) => entry.data),
			skills: skillEntries.map((entry) => entry.data),
			experience: experienceEntries.map((entry) => entry.data),
			education: educationEntries.map((entry) => entry.data),
			projects: projectEntries.map((entry) => entry.data),
			personalLinks: personalLinkEntries.map((entry) => entry.data),
			contact: contactEntries.map((entry) => entry.data),
			assets: assetEntries.map((entry) => entry.data),
		},
		icons,
	);
}
