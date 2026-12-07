-- QuickHire: rewrite the copy of the 48 built-in listings.
--
-- Paste this whole file into the Supabase SQL editor for project nwkztzuwmrceixlnkuui
-- and run it once. It is one transaction.
--
-- Safe to run twice. Every statement finds its row by the slug the row has now, so a
-- second run matches nothing and changes nothing. No statement can touch a row it does
-- not name, and no new slug collides with an old one.
--
-- Order matters against the deploy, not inside this file: run this first. On its own it
-- already fixes what candidates see, because the site reads listings from this table.
-- The deploy that follows adds the old-slug redirects and the cleaned page bundle.

begin;

update public.offers set
  slug = 'customer-care-representative-english',
  title = 'Customer care representative, English',
  company = 'Leading Global Bank',
  salary_text = 'Up to EGP 21,624 per month',
  location = 'Giza – Smart Village',
  shift_type = 'Rotational shifts, including nights',
  summary = 'Customer care in English for a global bank''s UK and Middle East customers, hybrid from Smart Village.',
  description = 'You will take customer enquiries in English for a leading global bank, covering customers in the UK and in the Middle East. The role is hybrid: some days on site in Smart Village and some from home, depending on business need, and new joiners train fully on site. Shifts rotate, including nights, and transport is provided door to door at night for women. Interviews are held on site in Smart Village on Mondays and Thursdays at 12 pm.',
  requirements = ARRAY['Fluent English (B2+ to C1)', 'Graduate, with no more than three years of experience since graduating', 'Egyptian national with a place to stay in Cairo or Giza', 'Aged 35 or under']::text[],
  benefits = ARRAY['Medical and social insurance', 'Paid training', 'Career path and promotion opportunities', 'Transport door to door at night for women']::text[]
where slug = 'english-speaking-customer-care-representative-hsbc-bank-1';

update public.offers set
  slug = 'customer-care-representative-english-2',
  title = 'Customer care representative, English',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 19,000 to 19,500 per month, net',
  location = 'Cairo – New Cairo',
  shift_type = 'Rotational shifts, including nights',
  summary = 'English-language customer care for an international account, based in New Cairo.',
  description = 'You will handle customer contacts in English for an international account, working from the company''s site in New Cairo. The specific account is assigned after interview, based on your interview score. Shifts rotate and include nights, so you need to be comfortable moving between day and night rotas. Pay rises by 10% after six months and 15% after one year.',
  requirements = ARRAY['Fluent English (B2 or C1)', 'Graduate', 'Egyptian national with a place to stay in Cairo or Giza', 'Aged 45 or under', 'Available for rotational and night shifts']::text[],
  benefits = ARRAY['Paid training', 'Medical and social insurance', 'Transportation provided', 'Pay rises of 10% after six months and 15% after one year', 'KPIs paid in euros, so the value rises with the euro rate']::text[]
where slug = 'english-speaking-customer-care-representative-teleperformance-1';

update public.offers set
  slug = 'customer-care-representative-german',
  title = 'Customer care representative, German',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 31,000 to 35,000 per month',
  location = 'Cairo – New Cairo',
  shift_type = 'Rotational shifts, including nights',
  summary = 'German-language customer care for an international account, based in New Cairo.',
  description = 'You will support customers in German for an international account, working from the company''s site in New Cairo. The account is assigned after interview, based on your interview score. Shifts rotate and include nights.',
  requirements = ARRAY['Fluent German (B2 or C1) with good English', 'Graduate', 'Egyptian national with a place to stay in Cairo or Giza', 'Aged 45 or under', 'Available for rotational and night shifts']::text[],
  benefits = ARRAY['Paid training', 'Medical and social insurance', 'Transportation provided', 'Promotion after six months', 'KPIs paid in euros, so the value rises with the euro rate']::text[]
where slug = 'german-speaking-customer-care-representative-teleperformance-2';

update public.offers set
  slug = 'customer-care-representative-italian',
  title = 'Customer care representative, Italian',
  company = 'Top BPO Multinational',
  salary_text = 'Up to EGP 24,000 per month',
  location = 'Cairo – New Cairo',
  shift_type = 'Rotational shifts, including nights',
  summary = 'Italian-language customer care for an international account, based in New Cairo.',
  description = 'You will support customers in Italian for an international account, working from the company''s site in New Cairo. The account is assigned after interview, based on your interview score. Shifts rotate and include nights.',
  requirements = ARRAY['Fluent Italian (B2 or C1) with good English', 'Graduate', 'Egyptian national with a place to stay in Cairo or Giza', 'Aged 45 or under', 'Available for rotational and night shifts']::text[],
  benefits = ARRAY['Paid training', 'Medical and social insurance', 'Transportation provided', 'Promotion after six months', 'KPIs paid in euros, so the value rises with the euro rate']::text[]
where slug = 'italian-speaking-customer-care-representative-teleperformance-3';

update public.offers set
  slug = 'customer-care-representative-spanish',
  title = 'Customer care representative, Spanish',
  company = 'Top BPO Multinational',
  salary_text = 'Up to EGP 26,000 per month',
  location = 'Cairo – New Cairo',
  shift_type = 'Rotational shifts, including nights',
  summary = 'Spanish-language customer care for an international account, based in New Cairo.',
  description = 'You will support customers in Spanish for an international account, working from the company''s site in New Cairo. The account is assigned after interview, based on your interview score. Shifts rotate and include nights.',
  requirements = ARRAY['Fluent Spanish (B2 or C1) with good English', 'Graduate', 'Egyptian national with a place to stay in Cairo or Giza', 'Aged 45 or under', 'Available for rotational and night shifts']::text[],
  benefits = ARRAY['Paid training', 'Medical and social insurance', 'Transportation provided', 'Promotion after six months', 'KPIs paid in euros, so the value rises with the euro rate']::text[]
where slug = 'spanish-speaking-customer-care-representative-teleperformance-4';

update public.offers set
  slug = 'customer-care-representative-french',
  title = 'Customer care representative, French',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 27,500 to 32,700 per month',
  location = 'Cairo – New Cairo',
  shift_type = 'Rotational shifts, including nights',
  summary = 'French-language customer care for an international account, based in New Cairo.',
  description = 'You will support customers in French for an international account, working from the company''s site in New Cairo. The account is assigned after interview, based on your interview score, and the pay band reflects the account and profile. Shifts rotate and include nights.',
  requirements = ARRAY['Fluent French (B2 or C1) with good English', 'Graduate', 'Egyptian national with a place to stay in Cairo or Giza', 'Aged 45 or under', 'Available for rotational and night shifts']::text[],
  benefits = ARRAY['Paid training', 'Medical and social insurance', 'Transportation provided', 'Promotion after six months', 'KPIs paid in euros, so the value rises with the euro rate']::text[]
where slug = 'french-speaking-customer-care-representative-teleperformance-5';

update public.offers set
  slug = 'customer-care-representative-dutch',
  title = 'Customer care representative, Dutch',
  company = 'Top BPO Multinational',
  salary_text = 'Up to EGP 51,000 per month',
  location = 'Cairo – New Cairo',
  shift_type = 'Rotational shifts, including nights',
  summary = 'Dutch-language customer care for an international account, based in New Cairo.',
  description = 'You will support customers in Dutch for an international account, working from the company''s site in New Cairo. The account is assigned after interview, based on your interview score. Shifts rotate and include nights.',
  requirements = ARRAY['Fluent Dutch (B2 or C1) with good English', 'Previous customer service experience', 'Graduate', 'Egyptian national with a place to stay in Cairo or Giza', 'Aged 45 or under']::text[],
  benefits = ARRAY['Paid training', 'Medical and social insurance', 'Transportation provided', 'Promotion after six months', 'KPIs paid in euros, so the value rises with the euro rate']::text[]
where slug = 'dutch-speaking-customer-care-representative-teleperformance-6';

update public.offers set
  slug = 'customer-care-executive-english-sales-and-upselling',
  title = 'Customer care executive, English (sales and upselling)',
  company = 'Global Outsourcing Leader',
  salary_text = 'EGP 15,527 per month, net',
  location = 'Cairo – Maadi',
  shift_type = 'Rotational shifts, including evenings and weekends',
  summary = 'Inbound customer care for US customers with a sales and upselling element, in Maadi.',
  description = 'You will take inbound calls from customers in the United States, answering their questions and helping them get what they need. The role carries a sales and upselling target alongside the customer care work. Shifts rotate and include evenings, weekends and public holidays. The team works on site at Maadi Technology Park.',
  requirements = ARRAY['Fluent English (C1)', 'Previous customer service or sales experience, ideally in a call centre', 'Graduate, with a bachelor''s degree preferred', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Night allowance of EGP 2,324', 'Performance bonus of up to EGP 48,000 a year, based on KPIs', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'english-speaking-customer-care-representative-eclerx-egypt-1';

update public.offers set
  slug = 'customer-care-representative-english-3',
  title = 'Customer care representative, English',
  company = 'Global Outsourcing Leader',
  salary_text = 'EGP 16,000 per month, net',
  location = 'Cairo – Maadi',
  shift_type = 'Rotational shifts, including nights',
  summary = 'English-language customer care for an international account at Maadi Technology Park.',
  description = 'You will handle customer contacts in English for an international account, working on site at Maadi Technology Park. Shifts rotate and include nights, and transport is provided after 9 pm. Previous customer service experience is required.',
  requirements = ARRAY['Fluent English (B2+ or C1)', 'Previous customer service experience', 'Graduate', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Paid training', 'Medical and social insurance', 'Transport provided after 9 pm']::text[]
where slug = 'english-speaking-customer-care-representative-igt-1';

update public.offers set
  slug = 'customer-care-representative-german-2',
  title = 'Customer care representative, German',
  company = 'Global Outsourcing Leader',
  salary_text = 'EGP 31,000 to 35,000 per month, net',
  location = 'Egypt (Remote)',
  shift_type = 'Rotational shifts, including nights',
  summary = 'German-language customer care on a remote contract, with interviews at Maadi.',
  description = 'You will support customers in German for an international account, working remotely from anywhere in Egypt. Interviews are held on site at the Maadi office. Shifts rotate and include nights. At least six months of experience in customer service or in a GDS role is required.',
  requirements = ARRAY['Fluent German (C1) with B1 English', 'At least six months of experience in customer service or GDS', 'Graduate', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Paid training', 'Medical and social insurance']::text[]
where slug = 'german-speaking-customer-care-representative-igt-2';

update public.offers set
  slug = 'customer-care-representative-italian-2',
  title = 'Customer care representative, Italian',
  company = 'Global Outsourcing Leader',
  salary_text = 'Up to EGP 28,000 per month, net',
  location = 'Egypt (Remote)',
  shift_type = 'Rotational shifts, including nights',
  summary = 'Italian-language customer care on a remote contract, with interviews at Maadi.',
  description = 'You will support customers in Italian for an international account, working remotely from anywhere in Egypt. Interviews are held on site at the Maadi office. Shifts rotate and include nights. At least six months of experience in customer service or in a GDS role is required.',
  requirements = ARRAY['Fluent Italian (C1) with B1 English', 'At least six months of experience in customer service or GDS', 'Graduate', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Paid training', 'Medical and social insurance']::text[]
where slug = 'italian-speaking-customer-care-representative-igt-3';

update public.offers set
  slug = 'customer-care-representative-spanish-2',
  title = 'Customer care representative, Spanish',
  company = 'Global Outsourcing Leader',
  salary_text = 'EGP 28,000 per month, net',
  location = 'Egypt (Remote)',
  shift_type = 'Rotational shifts, including nights',
  summary = 'Spanish-language customer care on a remote contract, with interviews at Maadi.',
  description = 'You will support customers in Spanish for an international account, working remotely from anywhere in Egypt. Interviews are held on site at the Maadi office. Shifts rotate and include nights. At least six months of experience in customer service or in a GDS role is required.',
  requirements = ARRAY['Fluent Spanish (C1) with B1 English', 'At least six months of experience in customer service or GDS', 'Graduate', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Paid training', 'Medical and social insurance']::text[]
where slug = 'spanish-speaking-customer-care-representative-igt-4';

update public.offers set
  slug = 'customer-care-representative-french-2',
  title = 'Customer care representative, French',
  company = 'Global Outsourcing Leader',
  salary_text = 'EGP 25,000 to 30,000 per month, net',
  location = 'Egypt (Remote)',
  shift_type = 'Rotational shifts, including nights',
  summary = 'French-language customer care on a remote contract, with interviews at Maadi.',
  description = 'You will support customers in French for an international account, working remotely from anywhere in Egypt. Interviews are held on site at the Maadi office. Shifts rotate and include nights. At least six months of experience in customer service or in a GDS role is required.',
  requirements = ARRAY['Fluent French (C1) with B1 English', 'At least six months of experience in customer service or GDS', 'Graduate', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Paid training', 'Medical and social insurance']::text[]
where slug = 'french-speaking-customer-care-representative-igt-5';

update public.offers set
  slug = 'customer-care-representative-dutch-2',
  title = 'Customer care representative, Dutch',
  company = 'Global Outsourcing Leader',
  salary_text = 'EGP 45,000 per month, net',
  location = 'Egypt (Remote)',
  shift_type = 'Rotational shifts, including nights',
  summary = 'Dutch-language customer care on a remote contract, with interviews at Maadi.',
  description = 'You will support customers in Dutch for an international account, working remotely from anywhere in Egypt. Interviews are held on site at the Maadi office. Shifts rotate and include nights. At least six months of experience in customer service or in a GDS role is required.',
  requirements = ARRAY['Fluent Dutch (C1) with B1 English', 'At least six months of experience in customer service or GDS', 'Graduate', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Paid training', 'Medical and social insurance']::text[]
where slug = 'dutch-speaking-customer-care-representative-igt-6';

update public.offers set
  slug = 'customer-care-representative-portuguese',
  title = 'Customer care representative, Portuguese',
  company = 'Global Outsourcing Leader',
  salary_text = 'EGP 27,600 per month, net',
  location = 'Egypt (Remote)',
  shift_type = 'Rotational shifts, including nights',
  summary = 'Portuguese-language customer care on a remote contract, with interviews at Maadi.',
  description = 'You will support customers in Portuguese for an international account, working remotely from anywhere in Egypt. Interviews are held on site at the Maadi office. Shifts rotate and include nights. At least six months of experience in customer service or in a GDS role is required.',
  requirements = ARRAY['Fluent Portuguese (C1) with B1 English', 'At least six months of experience in customer service or GDS', 'Graduate', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Paid training', 'Medical and social insurance']::text[]
where slug = 'portuguese-speaking-customer-care-representative-igt-7';

update public.offers set
  slug = 'customer-care-representative-spanish-online-interviews',
  title = 'Customer care representative, Spanish (online interviews)',
  company = 'Top BPO Multinational',
  salary_text = 'Up to EGP 30,000 per month',
  location = 'Giza – 6th of October',
  shift_type = 'Rotational shifts, 24/7',
  summary = 'Spanish-language customer care in 6th of October, with interviews held online.',
  description = 'You will support customers in Spanish for an international account, working on site in 6th of October. Interviews are held online. Shifts rotate across a 24/7 schedule. Transport is provided door to door for women from 10 pm.',
  requirements = ARRAY['Fluent Spanish (B2+ or C1) with B1 English', 'Graduate', 'Egyptian national', 'Aged 40 or under']::text[],
  benefits = ARRAY['Allowance on top of the salary', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities', 'Transport door to door for women from 10 pm']::text[]
where slug = 'spanish-online-interviews-speaking-customer-care-representative-alorica-1';

update public.offers set
  slug = 'travel-agent-english-us-airline-account',
  title = 'Travel agent, English (US airline account)',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 19,375 per month, gross',
  location = 'Giza – Sheikh Zayed',
  shift_type = 'Rotational shifts, 24/7',
  summary = 'Travel agent role on a US airline account, working in English from Sheikh Zayed.',
  description = 'You will work as a travel agent on a US airline account, helping customers in English with their travel. The role is based on site in Sheikh Zayed. Shifts rotate across a 24/7 schedule. Transport is provided door to door for women from 10 pm.',
  requirements = ARRAY['Fluent English (B2+ or C1)', 'At least six months of experience', 'Graduate or dropout', 'Egyptian national', 'Aged 40 or under']::text[],
  benefits = ARRAY['KPIs of EGP 1,938 a month', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities', 'Transport door to door for women from 10 pm']::text[]
where slug = 'english-airline-us-market-travel-agent--alorica-2';

update public.offers set
  slug = 'customer-care-representative-english-airline-account',
  title = 'Customer care representative, English (airline account)',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 16,500 per month, gross',
  location = 'Giza – Sheikh Zayed',
  shift_type = 'Rotational shifts, 24/7',
  summary = 'Customer care on an airline account, working in English from Sheikh Zayed.',
  description = 'You will handle customer contacts in English for an airline account, based on site in Sheikh Zayed. Shifts rotate across a 24/7 schedule. Transport is provided door to door for women from 10 pm.',
  requirements = ARRAY['Fluent English (B2+ or C1)', 'Graduate or dropout', 'Egyptian national', 'Aged 40 or under']::text[],
  benefits = ARRAY['KPIs of EGP 1,650 a month', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities', 'Transport door to door for women from 10 pm']::text[]
where slug = 'english-airline-irish-speaking-customer-care-representative-alorica-3';

update public.offers set
  slug = 'customer-care-representative-english-online-marketplace-account',
  title = 'Customer care representative, English (online marketplace account)',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 19,375 per month, gross',
  location = 'Giza – Sheikh Zayed',
  shift_type = 'Rotational shifts, 24/7',
  summary = 'Customer care for an online marketplace''s US customers, in English, from Sheikh Zayed.',
  description = 'You will support customers of an online marketplace in English, based on site in Sheikh Zayed. Shifts rotate across a 24/7 schedule. Transport is provided door to door for women from 10 pm.',
  requirements = ARRAY['Fluent English (B2+ or C1)', 'Graduate or dropout', 'Egyptian national', 'Aged 40 or under']::text[],
  benefits = ARRAY['KPIs of EGP 1,938 a month', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities', 'Transport door to door for women from 10 pm']::text[]
where slug = 'english-online-marketplace-us-market-speaking-customer-care-representative-alorica-4';

update public.offers set
  slug = 'customer-care-representative-english-medical-account',
  title = 'Customer care representative, English (medical account)',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 18,500 per month, gross',
  location = 'Giza – Sheikh Zayed',
  shift_type = 'Rotational shifts, 3 pm to 6 am',
  summary = 'Customer care on a medical account, working in English from Sheikh Zayed.',
  description = 'You will handle customer contacts in English for a medical account, based on site in Sheikh Zayed. Shifts rotate between 3 pm and 6 am. Transport is provided door to door for women from 10 pm.',
  requirements = ARRAY['Fluent English (B2+ or C1)', 'At least six months of experience', 'Graduate or dropout', 'Egyptian national', 'Aged 40 or under']::text[],
  benefits = ARRAY['KPIs of EGP 1,850 a month after probation', 'Night allowance of EGP 1,000', 'Medical and social insurance', 'Paid training', 'Transport door to door for women from 10 pm']::text[]
where slug = 'english-medical-speaking-customer-care-representative-alorica-5';

update public.offers set
  slug = 'telesales-agent-english-us-accounts',
  title = 'Telesales agent, English (US accounts)',
  company = 'Confidential Company',
  salary_text = 'EGP 12,000 per month, plus commission',
  location = 'Cairo – Nasr City',
  shift_type = 'Fixed shift, 3 pm to 11 pm',
  summary = 'Telesales to US accounts in English, from Nasr City, with Saturday and Sunday off.',
  description = 'You will make outbound telesales calls to customers in the United States, working in English from the company''s office in Nasr City. The shift runs from 3 pm to 11 pm, with Saturday and Sunday off. Transport is provided for US accounts, with a door-to-door return trip for women.',
  requirements = ARRAY['Fluent English (C1)', 'Graduate or undergraduate', 'Egyptian national', 'Aged 18 to 28', 'Previous sales experience is an advantage']::text[],
  benefits = ARRAY['Commission and KPIs on top of basic pay', 'Saturday and Sunday off', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'english-telesales-us-accounts-speaking-customer-care-representative-ttc-1';

update public.offers set
  slug = 'customer-care-representative-english-night-shifts',
  title = 'Customer care representative, English (night shifts)',
  company = 'Top BPO Multinational',
  salary_text = 'Up to EGP 19,000 per month, gross',
  location = 'Cairo – Nasr City',
  shift_type = 'Night and overnight shifts, 3 pm to 7 am',
  summary = 'English-language customer care on night shifts at City Stars, Nasr City.',
  description = 'You will handle customer contacts in English for an international account, based at City Stars in Nasr City. Shifts fall between 3 pm and 7 am, so you need to be available for night and overnight work. Transport runs from set pickup points before 11 pm; after 11 pm it is door to door for women and drop-off across Cairo and Giza for men.',
  requirements = ARRAY['Fluent English (B2 to C1)', 'Graduate or dropout, with no other commitments for the next six months', 'Egyptian national', 'Aged 50 or under', 'Available for night and overnight shifts']::text[],
  benefits = ARRAY['Overnight allowance', 'Social and medical insurance', 'Transport from set pickup points before 11 pm', 'Door-to-door transport for women after 11 pm, drop-off in Cairo and Giza for men']::text[]
where slug = 'english-account-online-interview-speaking-customer-care-representative-vxi-global-1';

update public.offers set
  slug = 'back-office-representative-spanish-chat-email-and-outbound-calls',
  title = 'Back office representative, Spanish (chat, email and outbound calls)',
  company = 'Confidential Company',
  salary_text = 'EGP 25,200 per month, net',
  location = 'Cairo – Heliopolis',
  shift_type = 'Fixed evening shifts',
  summary = 'Back office work in Spanish across chat, email and outbound calls, from Heliopolis.',
  description = 'You will join a back office team, handling chat, email and outbound calls in Spanish. The role is based in Heliopolis. Shifts run from 3 pm to 12 am or from 4 pm to 1 am. Transport is provided after the shift from set pickup points.',
  requirements = ARRAY['Fluent Spanish (B2 to C1) and English', 'Graduate, undergraduate or foreign national with a valid visa', 'Aged 40 or under']::text[],
  benefits = ARRAY['Medical and social insurance for Egyptian staff', 'Paid training', 'Career path and promotion opportunities', 'Transport after the shift from set pickup points']::text[]
where slug = 'spanish-chat-and-emails-and-outbound-calls-speaking-customer-care-representative-innovative-work-solutions-1';

update public.offers set
  slug = 'back-office-representative-english-chat-email-and-outbound-calls',
  title = 'Back office representative, English (chat, email and outbound calls)',
  company = 'Confidential Company',
  salary_text = 'EGP 15,200 per month, net',
  location = 'Cairo – Heliopolis',
  shift_type = 'Fixed evening shifts',
  summary = 'Back office work in English across chat, email and outbound calls, from Heliopolis.',
  description = 'You will join a back office team, handling chat, email and outbound calls in English. The role is based in Heliopolis. Shifts run from 3 pm to 12 am or from 4 pm to 1 am. Transport is provided after the shift from set pickup points.',
  requirements = ARRAY['Fluent English (B2+ to C1)', 'Graduate, undergraduate or foreign national with a valid visa', 'Aged 40 or under']::text[],
  benefits = ARRAY['Medical and social insurance for Egyptian staff', 'Paid training', 'Career path and promotion opportunities', 'Transport after the shift from set pickup points']::text[]
where slug = 'english-chat-and-emails-and-outbound-calls-speaking-customer-care-representative-innovative-work-solutions-2';

update public.offers set
  slug = 'hotel-survey-specialist-english-us-account',
  title = 'Hotel survey specialist, English (US account)',
  company = 'Confidential Company',
  salary_text = 'EGP 12,000 per month',
  location = 'Cairo – New Cairo',
  shift_type = 'Fixed afternoon and evening shifts, Monday to Friday',
  summary = 'Hotel surveys for a US account in English, from New Cairo, Monday to Friday.',
  description = 'You will run hotel surveys for a US account, speaking with guests in English about their stay. The role is based at the Sheraton in New Cairo and runs Monday to Friday, with shifts starting between 3 pm and 5 pm and ending between midnight and 2 am. Transport is provided for women only.',
  requirements = ARRAY['Fluent English (C1)', 'Graduate or undergraduate', 'Egyptian national', 'Aged 18 to 35', 'Previous customer service experience is an advantage']::text[],
  benefits = ARRAY['KPIs of EGP 2,000 a month', 'Commission', 'Medical and social insurance after three months', 'Paid training', 'Career path and promotion opportunities', 'Transport for women']::text[]
where slug = 'english-hotel-survey-specialist-usa-account--lts-1';

update public.offers set
  slug = 'customer-care-representative-dutch-3',
  title = 'Customer care representative, Dutch',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 62,000 per month, gross',
  location = 'Giza – Smart Village',
  shift_type = 'Rotational shifts, 8 hours between 9 am and 9 pm',
  summary = 'Dutch-language customer care in Smart Village on daytime rotational shifts.',
  description = 'You will support customers in Dutch for an international account, working on site in Smart Village. Shifts are eight hours and rotate between 9 am and 9 pm, so there are no overnight shifts. Transport is provided.',
  requirements = ARRAY['Fluent Dutch (B2 to C1)', 'Previous customer service experience', 'Graduate or undergraduate', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Transportation provided', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'dutch-monolingual-speaking-customer-care-representative-enable-outsourcing-1';

update public.offers set
  slug = 'customer-care-representative-french-fixed-morning-shift',
  title = 'Customer care representative, French (fixed morning shift)',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 31,500 per month',
  location = 'Giza – Smart Village',
  shift_type = 'Fixed morning shift, 10 am to 7 pm',
  summary = 'French-language customer care in Smart Village on a fixed morning shift.',
  description = 'You will support customers in French for an international account, working on site in Smart Village. The shift is fixed, from 10 am to 7 pm. Transport is provided.',
  requirements = ARRAY['Fluent French (B2 to C1)', 'Previous customer service experience', 'Graduate', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Transportation provided', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'french-monolingual-speaking-customer-care-representative-enable-outsourcing-2';

update public.offers set
  slug = 'customer-care-representative-german-fixed-morning-shift',
  title = 'Customer care representative, German (fixed morning shift)',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 39,200 per month',
  location = 'Giza – Smart Village',
  shift_type = 'Fixed morning shift, 10 am to 7 pm',
  summary = 'German-language customer care in Smart Village on a fixed morning shift.',
  description = 'You will support customers in German for an international account, working on site in Smart Village. The shift is fixed, from 10 am to 7 pm. Transport is provided.',
  requirements = ARRAY['Fluent German (B2 to C1)', 'Previous customer service experience', 'Graduate', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Transportation provided', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'german-monolingual-speaking-customer-care-representative-enable-outsourcing-3';

update public.offers set
  slug = 'customer-care-representative-portuguese-2',
  title = 'Customer care representative, Portuguese',
  company = 'Top BPO Multinational',
  salary_text = 'Up to EGP 42,000 per month, gross',
  location = 'Giza – Smart Village',
  shift_type = 'Rotational shifts, 8 hours between 9 am and 9 pm',
  summary = 'Portuguese-language customer care in Smart Village on daytime rotational shifts.',
  description = 'You will support customers in Portuguese for an international account, working on site in Smart Village. Shifts are eight hours and rotate between 9 am and 9 pm, so there are no overnight shifts. Transport is provided. Typing speed of at least 20 words per minute is required.',
  requirements = ARRAY['Fluent Portuguese (B2 to C1)', 'Previous customer service experience', 'Graduate or undergraduate', 'Egyptian national or foreign national with a valid visa', 'Aged 45 or under', 'Typing speed of at least 20 words per minute']::text[],
  benefits = ARRAY['Transportation provided', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'portuguese-monolingual-speaking-customer-care-representative-enable-outsourcing-4';

update public.offers set
  slug = 'customer-care-representative-spanish-3',
  title = 'Customer care representative, Spanish',
  company = 'Top BPO Multinational',
  salary_text = 'Up to EGP 38,000 per month, gross',
  location = 'Giza – Smart Village',
  shift_type = 'Rotational shifts, 8 hours between 9 am and 9 pm',
  summary = 'Spanish-language customer care in Smart Village on daytime rotational shifts.',
  description = 'You will support customers in Spanish for an international account, working on site in Smart Village. Shifts are eight hours and rotate between 9 am and 9 pm, so there are no overnight shifts. Transport is provided.',
  requirements = ARRAY['Fluent Spanish (B2 to C1)', 'Previous customer service experience', 'Graduate', 'Egyptian national or foreign national with a valid visa', 'Aged 45 or under']::text[],
  benefits = ARRAY['Transportation provided', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'spanish-monolingual-speaking-customer-care-representative-enable-outsourcing-5';

update public.offers set
  slug = 'customer-care-representative-english-4',
  title = 'Customer care representative, English',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 20,300 to 26,400 per month, gross',
  location = 'Cairo – Maadi',
  shift_type = 'Rotational shifts',
  summary = 'English-language customer care at Maadi Technology Park, with pay set by English level.',
  description = 'You will handle customer contacts in English for an international account, working on site at Maadi Technology Park. Shifts rotate. Pay depends on your English level and how much experience you bring. Transport is provided.',
  requirements = ARRAY['Fluent English (B2+ to C1)', 'Previous customer service experience', 'Graduate or dropout', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Transportation provided', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'english-account-speaking-customer-care-representative-ttec-1';

update public.offers set
  slug = 'customer-care-representative-french-bilingual',
  title = 'Customer care representative, French (bilingual)',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 30,718 per month, gross',
  location = 'Cairo – Maadi',
  shift_type = 'Rotational shifts, starting from 8 am',
  summary = 'Bilingual French and English customer care at Maadi Technology Park.',
  description = 'You will support customers in French, with English as the second working language, for an international account at Maadi Technology Park. Shifts rotate from 8 am onwards. Transport is provided.',
  requirements = ARRAY['Fluent French (C1) and English (B2)', 'Previous customer service experience', 'Graduate or dropout', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Transportation provided', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'french-account-bilingual-speaking-customer-care-representative-ttec-2';

update public.offers set
  slug = 'customer-care-representative-german-bilingual',
  title = 'Customer care representative, German (bilingual)',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 48,500 per month, gross',
  location = 'Cairo – Maadi',
  shift_type = 'Rotational shifts, starting from 8 am',
  summary = 'Bilingual German and English customer care at Maadi Technology Park.',
  description = 'You will support customers in German, with English as the second working language, for an international account at Maadi Technology Park. Shifts rotate from 8 am onwards. Transport is provided.',
  requirements = ARRAY['Fluent German (C1) and English (B2)', 'Previous sales experience', 'Graduate or dropout', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Transportation provided', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'german-account-bilingual-speaking-customer-care-representative-ttec-3';

update public.offers set
  slug = 'customer-care-representative-dutch-bilingual',
  title = 'Customer care representative, Dutch (bilingual)',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 63,394 per month, gross',
  location = 'Cairo – Maadi',
  shift_type = 'Rotational shifts, starting from 8 am',
  summary = 'Bilingual Dutch and English customer care at Maadi Technology Park.',
  description = 'You will support customers in Dutch, with English as the second working language, for an international account at Maadi Technology Park. Shifts rotate from 8 am onwards. Transport is provided.',
  requirements = ARRAY['Fluent Dutch (C1) and English (B2)', 'Previous sales experience', 'Graduate or dropout', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Transportation provided', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'dutch-account-bilingual-speaking-customer-care-representative-ttec-4';

update public.offers set
  slug = 'customer-care-representative-spanish-bilingual',
  title = 'Customer care representative, Spanish (bilingual)',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 33,428 per month, gross',
  location = 'Cairo – Maadi',
  shift_type = 'Rotational shifts, starting from 8 am',
  summary = 'Bilingual Spanish and English customer care at Maadi Technology Park.',
  description = 'You will support customers in Spanish, with English as the second working language, for an international account at Maadi Technology Park. Shifts rotate from 8 am onwards. Transport is provided.',
  requirements = ARRAY['Fluent Spanish (C1) and English (B2)', 'Previous sales experience', 'Graduate or dropout', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Transportation provided', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'spanish-account-bilingual-speaking-customer-care-representative-ttec-5';

update public.offers set
  slug = 'customer-care-representative-italian-bilingual',
  title = 'Customer care representative, Italian (bilingual)',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 33,428 per month, gross',
  location = 'Cairo – Maadi',
  shift_type = 'Rotational shifts, starting from 8 am',
  summary = 'Bilingual Italian and English customer care at Maadi Technology Park.',
  description = 'You will support customers in Italian, with English as the second working language, for an international account at Maadi Technology Park. Shifts rotate from 8 am onwards. Transport is provided.',
  requirements = ARRAY['Fluent Italian (C1) and English (B2)', 'Previous sales experience', 'Graduate or dropout', 'Egyptian national', 'Aged 45 or under']::text[],
  benefits = ARRAY['Transportation provided', 'Medical and social insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'italian-account-bilingual-speaking-customer-care-representative-ttec-6';

update public.offers set
  slug = 'technical-support-representative-english',
  title = 'Technical support representative, English',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 18,400 per month',
  location = 'Cairo – New Cairo',
  shift_type = 'Rotational shifts',
  summary = 'English-language technical support in New Cairo, open to candidates with no experience.',
  description = 'You will take technical support contacts in English, helping customers get their products and services working again. The role is based in Fifth Settlement, New Cairo. Shifts rotate. Transport is provided from set pickup points. No previous experience is needed, but strong English is essential.',
  requirements = ARRAY['Strong English (B2+ or C1)', 'Graduate or dropout', 'Aged 40 or under']::text[],
  benefits = ARRAY['Transport from set pickup points', 'Social and medical insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'english-technical-support-sutherland-1';

update public.offers set
  slug = 'retention-specialist-english',
  title = 'Retention specialist, English',
  company = 'Top BPO Multinational',
  salary_text = 'Up to EGP 23,000 per month, net',
  location = 'Cairo – New Cairo',
  shift_type = 'Rotational shifts, including nights',
  summary = 'Retention work in English for an international account, based in New Cairo.',
  description = 'You will work on customer retention in English, keeping customers with the service and resolving the reasons they want to leave. The role is based in Fifth Settlement, New Cairo. Shifts rotate and include night and overnight work. Transport is provided from set pickup points.',
  requirements = ARRAY['Fluent English (B2+ or C1)', 'Graduate', 'Aged 40 or under', 'Sales experience preferred']::text[],
  benefits = ARRAY['Pay includes 15% KPIs', 'Transport from set pickup points', 'Social and medical insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'english-retention-specialist-bmlg-sutherland-2';

update public.offers set
  slug = 'customer-care-representative-english-inbound-calls',
  title = 'Customer care representative, English (inbound calls)',
  company = 'Major Telecom Multinational',
  salary_text = 'EGP 12,547 per month',
  location = 'Cairo – Maadi',
  shift_type = 'Rotational shifts',
  summary = 'Inbound customer care calls in English for a telecom account in Maadi.',
  description = 'You will take inbound calls in English from customers of a telecom account, working on site in Maadi (Degla). Shifts rotate. Training is paid at the same basic rate as the role. Transport is not provided.',
  requirements = ARRAY['Good English (B1+)', 'Graduate', 'Egyptian national', 'Male candidates only', 'Aged 32 or under']::text[],
  benefits = ARRAY['Variable pay of EGP 2,453', 'Training paid at EGP 12,547', 'Social and medical insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = '101-account-inbound-calls-speaking-customer-care-representative-e-egypt-1';

update public.offers set
  slug = 'outbound-sales-representative-english',
  title = 'Outbound sales representative, English',
  company = 'Major Telecom Multinational',
  salary_text = 'EGP 13,254 per month',
  location = 'Cairo – Maadi',
  shift_type = 'Fixed morning shift, 7 am to 4 pm',
  summary = 'Outbound sales calls in English on a fixed morning shift in Maadi.',
  description = 'You will make outbound sales calls in English for a telecom account, working on site in Maadi (Degla). The shift is fixed, from 7 am to 4 pm. Commission is uncapped. Training is paid at the same basic rate as the role. Transport is not provided.',
  requirements = ARRAY['Fluent English (B2)', 'Graduate', 'Egyptian national', 'Aged 32 or under']::text[],
  benefits = ARRAY['Uncapped commission', 'Variable pay of EGP 2,633', 'Training paid at EGP 13,254', 'Social and medical insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'ts-eng-account-outbound-calls-speaking-customer-care-representative-e-egypt-2';

update public.offers set
  slug = 'customer-care-representative-english-chat-and-outbound-calls',
  title = 'Customer care representative, English (chat and outbound calls)',
  company = 'Major Telecom Multinational',
  salary_text = 'EGP 14,647 per month',
  location = 'Cairo – Maadi',
  shift_type = 'Rotational shifts',
  summary = 'Non-voice customer care in English across chat and outbound calls, in Maadi.',
  description = 'You will handle chat and outbound calls in English for a telecom account, working on site in Maadi (Degla). The role is non-voice for the chat side, with outbound calls as part of the mix. Shifts rotate. Training is paid at the same basic rate as the role. Transport is not provided.',
  requirements = ARRAY['Fluent English (B2)', 'Graduate', 'Egyptian national', 'Male candidates only', 'Aged 32 or under']::text[],
  benefits = ARRAY['Variable pay of EGP 2,853', 'Training paid at EGP 14,647', 'Social and medical insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'non-voice-chat-calls-outbound-speaking-customer-care-representative-e-egypt-3';

update public.offers set
  slug = 'retention-representative-english-inbound-calls',
  title = 'Retention representative, English (inbound calls)',
  company = 'Major Telecom Multinational',
  salary_text = 'EGP 12,136 per month',
  location = 'Cairo – Maadi',
  shift_type = 'Rotational shifts',
  summary = 'Inbound retention calls in English for a telecom account in Maadi.',
  description = 'You will take inbound retention calls in English for a telecom account, working on site in Maadi (Degla). The work focuses on keeping customers who are thinking of leaving. Shifts rotate. Training is paid at the same basic rate as the role. Transport is not provided.',
  requirements = ARRAY['Good English (B1+)', 'Graduate', 'Egyptian national', 'Male candidates only', 'Aged 32 or under']::text[],
  benefits = ARRAY['Variable pay of EGP 2,364', 'Training paid at EGP 12,136', 'Social and medical insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'retention-account-inbound-calls-speaking-customer-care-representative-e-egypt-4';

update public.offers set
  slug = 'customer-care-representative-english-small-business-account',
  title = 'Customer care representative, English (small business account)',
  company = 'Major Telecom Multinational',
  salary_text = 'EGP 13,254 per month',
  location = 'Cairo – Maadi',
  shift_type = 'Rotational shifts',
  summary = 'Inbound calls in English for a small business telecom account in Maadi.',
  description = 'You will take inbound calls in English from small business customers of a telecom account, working on site in Maadi (Degla). Shifts rotate. Training is paid at EGP 16,358, above the basic rate. Sales commission is paid on top. Transport is not provided.',
  requirements = ARRAY['Fluent English (B2)', 'Graduate', 'Egyptian national', 'Male candidates only', 'Aged 32 or under']::text[],
  benefits = ARRAY['Variable pay of EGP 2,633', 'Complexity allowance of EGP 3,113', 'Sales commission of up to 700 dirhams a month', 'Training paid at EGP 16,358', 'Social and medical insurance', 'Career path and promotion opportunities']::text[]
where slug = 'smb-intbound-calls-speaking-customer-care-representative-e-egypt-5';

update public.offers set
  slug = 'customer-care-representative-english-mobile-wallet-account',
  title = 'Customer care representative, English (mobile wallet account)',
  company = 'Major Telecom Multinational',
  salary_text = 'EGP 12,000 per month',
  location = 'Cairo – Maadi',
  shift_type = 'Rotational shifts',
  summary = 'Customer care in English for a mobile wallet service, based in Maadi.',
  description = 'You will support customers in English for a mobile wallet service, working on site in Maadi (Degla). Shifts rotate. Transport is not provided.',
  requirements = ARRAY['Good English (B1)', 'Graduate', 'Egyptian national', 'Male candidates only', 'Aged 32 or under']::text[],
  benefits = ARRAY['Social and medical insurance', 'Paid training', 'Career path and promotion opportunities']::text[]
where slug = 'e-money-speaking-customer-care-representative-e-egypt-6';

update public.offers set
  slug = 'customer-care-representative-english-5',
  title = 'Customer care representative, English',
  company = 'Top BPO Multinational',
  salary_text = 'EGP 18,000 to 20,000 per month, gross',
  location = 'Cairo – Maadi or Giza – Smart Village',
  shift_type = 'Rotational shifts, including nights',
  summary = 'English-language customer care in Maadi or Smart Village, on rotational shifts.',
  description = 'You will handle customer contacts in English for an international account, working on site at Maadi Technology Park or Smart Village. Shifts rotate and include nights and overnight work. Transport is provided to site. The account is assigned after interview, based on your interview score. Interviews are held on site, Monday to Friday.',
  requirements = ARRAY['Fluent English (B2 or C1)', 'Graduate', 'Egyptian national living in Cairo, with basic computer skills', 'Aged 40 or under', 'Clear military service status']::text[],
  benefits = ARRAY['Transportation provided to site', 'Social and medical insurance']::text[]
where slug = 'english-speaking-customer-care-representative-concentrix-1';

update public.offers set
  slug = 'customer-care-representative-german-rotational-shifts',
  title = 'Customer care representative, German (rotational shifts)',
  company = 'Top BPO Multinational',
  salary_text = 'Up to EGP 38,000 per month, gross',
  location = 'Giza – Smart Village',
  shift_type = 'Rotational shifts, including nights',
  summary = 'German-language customer care in Smart Village, on rotational shifts.',
  description = 'You will support customers in German for an international account, working on site in Smart Village. Shifts rotate and include nights and overnight work. Transport is provided to site. The account is assigned after interview, based on your interview score. Interviews are held on site, Monday to Friday.',
  requirements = ARRAY['Fluent German (B2 or C1) with excellent English', 'Graduate', 'Egyptian national or foreign national with a visa valid for at least three months', 'Aged 45 or under, with basic computer skills', 'Clear military service status']::text[],
  benefits = ARRAY['Transportation provided to site', 'Social and medical insurance']::text[]
where slug = 'german-speaking-customer-care-representative-concentrix-2';

update public.offers set
  slug = 'customer-care-representative-french-rotational-shifts',
  title = 'Customer care representative, French (rotational shifts)',
  company = 'Top BPO Multinational',
  salary_text = 'Up to EGP 27,000 per month, gross',
  location = 'Giza – Smart Village',
  shift_type = 'Rotational shifts, including nights',
  summary = 'French-language customer care in Smart Village, on rotational shifts.',
  description = 'You will support customers in French for an international account, working on site in Smart Village. Shifts rotate and include nights and overnight work. Transport is provided to site. The account is assigned after interview, based on your interview score. Interviews are held on site, Monday to Friday.',
  requirements = ARRAY['Fluent French (B2 or C1) with excellent English', 'Graduate', 'Egyptian national or foreign national with a visa valid for at least three months', 'Aged 45 or under, with basic computer skills', 'Clear military service status']::text[],
  benefits = ARRAY['Transportation provided to site', 'Social and medical insurance']::text[]
where slug = 'french-speaking-customer-care-representative-concentrix-3';

update public.offers set
  slug = 'customer-care-representative-english-remote',
  title = 'Customer care representative, English (remote)',
  company = 'Top BPO Multinational',
  salary_text = 'Pay to be discussed',
  location = 'Egypt (Remote)',
  shift_type = 'Rotational shifts',
  summary = 'Remote customer care in English, working from anywhere in Egypt.',
  description = 'You will handle customer contacts in English, working remotely from anywhere in Egypt. Shifts rotate.',
  requirements = ARRAY[]::text[],
  benefits = ARRAY[]::text[],
  status = 'draft'
where slug = 'conditions-speaking-customer-care-representative-concentrix-4';
-- The listing whose source held only internal posting notes stays out of the public list.
-- Guarded so the script does not fail if this table has no is_active column.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'offers' and column_name = 'is_active'
  ) then
    update public.offers set is_active = false
    where slug = 'customer-care-representative-english-remote';
  end if;
end $$;

commit;

-- Check: should return 48.
select count(*) as rewritten_listings
from public.offers
where slug in (
  'customer-care-representative-english',
  'customer-care-representative-english-2',
  'customer-care-representative-german',
  'customer-care-representative-italian',
  'customer-care-representative-spanish',
  'customer-care-representative-french',
  'customer-care-representative-dutch',
  'customer-care-executive-english-sales-and-upselling',
  'customer-care-representative-english-3',
  'customer-care-representative-german-2',
  'customer-care-representative-italian-2',
  'customer-care-representative-spanish-2',
  'customer-care-representative-french-2',
  'customer-care-representative-dutch-2',
  'customer-care-representative-portuguese',
  'customer-care-representative-spanish-online-interviews',
  'travel-agent-english-us-airline-account',
  'customer-care-representative-english-airline-account',
  'customer-care-representative-english-online-marketplace-account',
  'customer-care-representative-english-medical-account',
  'telesales-agent-english-us-accounts',
  'customer-care-representative-english-night-shifts',
  'back-office-representative-spanish-chat-email-and-outbound-calls',
  'back-office-representative-english-chat-email-and-outbound-calls',
  'hotel-survey-specialist-english-us-account',
  'customer-care-representative-dutch-3',
  'customer-care-representative-french-fixed-morning-shift',
  'customer-care-representative-german-fixed-morning-shift',
  'customer-care-representative-portuguese-2',
  'customer-care-representative-spanish-3',
  'customer-care-representative-english-4',
  'customer-care-representative-french-bilingual',
  'customer-care-representative-german-bilingual',
  'customer-care-representative-dutch-bilingual',
  'customer-care-representative-spanish-bilingual',
  'customer-care-representative-italian-bilingual',
  'technical-support-representative-english',
  'retention-specialist-english',
  'customer-care-representative-english-inbound-calls',
  'outbound-sales-representative-english',
  'customer-care-representative-english-chat-and-outbound-calls',
  'retention-representative-english-inbound-calls',
  'customer-care-representative-english-small-business-account',
  'customer-care-representative-english-mobile-wallet-account',
  'customer-care-representative-english-5',
  'customer-care-representative-german-rotational-shifts',
  'customer-care-representative-french-rotational-shifts',
  'customer-care-representative-english-remote'
);
