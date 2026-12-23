import { Brewery, BeerTrail, TravelGuide } from '../types';
import { directoryBreweries } from './breweries/directory';

const curatedBreweries: Brewery[] = [
  {
    id: 'flying-dog',
    slug: 'flying-dog-brewery',
    name: 'Flying Dog Brewery',
    type: 'Production',
    region: 'Central',
    status: 'Open',
    statusUpdatedAt: '2025-05-10',
    statusNotes: 'Normal taproom operating hours.',
    address: '4607 Wedgewood Blvd',
    city: 'Frederick',
    county: 'Frederick',
    state: 'MD',
    zipCode: '21703',
    phone: '301-694-7899',
    website: 'https://www.flyingdogbrewery.com',
    socialLinks: {
      facebook: 'https://facebook.com/flyingdog',
      instagram: 'https://instagram.com/flyingdogbrewery',
      twitter: 'https://twitter.com/flyingdog'
    },
    coordinates: { lat: 39.3621, lng: -77.4245 },
    description: 'One of the largest craft breweries in Maryland, known for its bold, expressive beers and distinctive label art by Ralph Steadman. Flying Dog is an iconic fixture of the Frederick craft beer scene.',
    image: 'https://images.unsplash.com/photo-1649798510566-4a52cd4fe463?auto=format&fit=crop&q=80&w=800',
    featured: true,
    hours: [
      { day: 'Thursday', hours: '4:00 PM - 9:00 PM' },
      { day: 'Friday', hours: '12:00 PM - 10:00 PM' },
      { day: 'Saturday', hours: '12:00 PM - 10:00 PM' },
      { day: 'Sunday', hours: '12:00 PM - 8:00 PM' },
    ],
    structuredHours: [
      { day: 'Thursday', isClosed: false, periods: [{ opens: '16:00', closes: '21:00' }] },
      { day: 'Friday', isClosed: false, periods: [{ opens: '12:00', closes: '22:00' }] },
      { day: 'Saturday', isClosed: false, periods: [{ opens: '12:00', closes: '22:00' }] },
      { day: 'Sunday', isClosed: false, periods: [{ opens: '12:00', closes: '20:00' }] },
      { day: 'Monday', isClosed: true },
      { day: 'Tuesday', isClosed: true },
      { day: 'Wednesday', isClosed: true }
    ],
    holidayExceptions: [
      { date: '2025-12-25', isClosed: true, notes: 'Christmas Day closure' }
    ],
    beerStyles: ['Belgian IPA', 'Imperial IPA', 'IPA', 'Pale Ale', 'Stout'],
    amenities: ['Tasting Room', 'Brewery Tours', 'Outdoor Seating', 'Food Trucks', 'Merch Shop'],
    lastVerified: '2026-12-14',
    verificationSource: 'Official Website & Socials',
    verificationStatus: 'Verified',
    verification: {
      general: { verified: true, sourceType: 'Official Website', sourceUrl: 'https://www.flyingdogbrewery.com', checkedAt: '2026-12-14', confidence: 'High' },
      hours: { verified: true, sourceType: 'Official Website', sourceUrl: 'https://www.flyingdogbrewery.com/visit', checkedAt: '2026-12-14', confidence: 'High' },
      address: { verified: true, sourceType: 'Official Website', checkedAt: '2026-12-14', confidence: 'High' },
      amenities: { verified: true, sourceType: 'Social Media', sourceUrl: 'https://instagram.com/flyingdogbrewery', checkedAt: '2026-12-14', confidence: 'Medium' }
    },
    highlights: ['Ralph Steadman Label Art Gallery', 'Expansive Outdoor Beer Garden', 'Small-Batch Experimental Brewhouse'],
    atmosphere: ['Industrial Chic', 'Artistic & Edgy', 'Lively Social Hub'],
    editorialRecommendations: [
      { category: 'beer', title: 'Raging Bitch Belgian IPA', notes: 'A classic Maryland craft beer icon combining Belgian yeast fruitiness with American hop bitterness.' },
      { category: 'food', title: 'Local Food Trucks', notes: 'Rotating weekly food trucks featuring Maryland crab cakes and artisanal tacos on weekends.' },
      { category: 'timing', title: 'Friday Happy Hour', notes: 'Arrive early around 4:00 PM on Friday to secure prime outdoor patio seating.' },
      { category: 'tip', title: 'Merch & Art Prints', notes: 'Check out the tasting room shop for limited-edition Steadman art prints and brewery apparel.' }
    ],
    curatedContent: {
      editorNotes: 'Flying Dog remains an indispensable pillar of Maryland craft beer history. The tasting room offers exclusive small-batch experimental releases not distributed anywhere else.',
      curatedTags: ['Flagship Pioneer', 'Must-Visit Frederick', 'Art & Craft']
    },
    relatedGuides: ['frederick-historic-brews']
  },
  {
    id: 'monocacy',
    slug: 'monocacy-brewing-company',
    name: 'Monocacy Brewing Company',
    type: 'Microbrewery',
    region: 'Central',
    status: 'Open',
    statusUpdatedAt: '2025-06-15',
    statusNotes: 'Taproom is open to visitors and outdoor patio seating is available.',
    address: '1783 N Market St',
    city: 'Frederick',
    county: 'Frederick',
    state: 'MD',
    zipCode: '21701',
    phone: '240-457-4232',
    website: 'https://monocacybrewing.com',
    socialLinks: {
      instagram: 'https://instagram.com/monocacybrewing',
      facebook: 'https://facebook.com/monocacybrewing'
    },
    coordinates: { lat: 39.4292, lng: -77.4045 },
    description: 'Tucked away in Frederick\'s historic district, Monocacy Brewing prides itself on producing high-quality craft beers with local Maryland ingredients, creating a true sense of place and community.',
    image: 'https://images.unsplash.com/photo-1566633806327-68e152aaf26d?auto=format&fit=crop&q=80&w=800',
    featured: true,
    hours: [
      { day: 'Thursday', hours: '4:00 PM - 8:00 PM' },
      { day: 'Friday', hours: '3:00 PM - 9:00 PM' },
      { day: 'Saturday', hours: '12:00 PM - 9:00 PM' },
      { day: 'Sunday', hours: '12:00 PM - 6:00 PM' },
    ],
    structuredHours: [
      { day: 'Thursday', isClosed: false, periods: [{ opens: '16:00', closes: '20:00' }] },
      { day: 'Friday', isClosed: false, periods: [{ opens: '15:00', closes: '21:00' }] },
      { day: 'Saturday', isClosed: false, periods: [{ opens: '12:00', closes: '21:00' }] },
      { day: 'Sunday', isClosed: false, periods: [{ opens: '12:00', closes: '18:00' }] },
      { day: 'Monday', isClosed: true },
      { day: 'Tuesday', isClosed: true },
      { day: 'Wednesday', isClosed: true }
    ],
    holidayExceptions: [],
    beerStyles: ['Pilsner', 'Hazy IPA', 'Red Ale', 'Stout'],
    amenities: ['Tasting Room', 'Outdoor Seating', 'Kid Friendly', 'Dog Friendly'],
    lastVerified: '2026-12-14',
    verificationSource: 'Official Website',
    verificationStatus: 'Verified',
    verification: {
      general: { verified: true, sourceType: 'Official Website', sourceUrl: 'https://monocacybrewing.com', checkedAt: '2026-12-14', confidence: 'High' },
      hours: { verified: true, sourceType: 'Official Website', checkedAt: '2026-12-14', confidence: 'High' }
    },
    highlights: ['Historic Warehouse Setting', 'Local Maryland Grown Ingredients', 'Family & Pet Friendly Patio'],
    atmosphere: ['Welcoming Neighborhood Spot', 'Rustic & Historic', 'Relaxed Outdoors'],
    editorialRecommendations: [
      { category: 'beer', title: 'Riot Rye Pale Ale', notes: 'Subtly spicy malt backbone balanced by vibrant floral and citrus hop notes.' },
      { category: 'tip', title: 'Patio Sunset Views', notes: 'The sunny outdoor patio is perfect for weekend afternoons with family and pets.' }
    ],
    curatedContent: {
      editorNotes: 'Great neighborhood atmosphere with a strong commitment to sourcing local Maryland agricultural ingredients.',
      curatedTags: ['Historic District', 'Community Favorite']
    },
    relatedGuides: ['frederick-historic-brews']
  },
  {
    id: 'idiom-brewing',
    slug: 'idiom-brewing-co',
    name: 'Idiom Brewing Co.',
    type: 'Microbrewery',
    region: 'Central',
    status: 'Open',
    statusUpdatedAt: '2025-06-20',
    statusNotes: 'Taproom and creek-front outdoor patio open daily.',
    address: '340 E Patrick St Suite 105',
    city: 'Frederick',
    county: 'Frederick',
    state: 'MD',
    zipCode: '21701',
    phone: '240-578-4152',
    website: 'https://idiombrewing.com',
    socialLinks: {
      instagram: 'https://instagram.com/idiombrewingco',
      facebook: 'https://facebook.com/idiombrewingco'
    },
    coordinates: { lat: 39.4140, lng: -77.4070 },
    description: 'Situated along Carroll Creek Linear Park in downtown Frederick, Idiom Brewing Co. crafts adventurous IPAs, fruited sours, and crisp lagers with a vibrant creek-front outdoor patio.',
    image: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&q=80&w=800',
    featured: true,
    hours: [
      { day: 'Wednesday', hours: '3:00 PM - 9:00 PM' },
      { day: 'Thursday', hours: '3:00 PM - 9:00 PM' },
      { day: 'Friday', hours: '12:00 PM - 10:00 PM' },
      { day: 'Saturday', hours: '12:00 PM - 10:00 PM' },
      { day: 'Sunday', hours: '12:00 PM - 7:00 PM' },
    ],
    structuredHours: [
      { day: 'Wednesday', isClosed: false, periods: [{ opens: '15:00', closes: '21:00' }] },
      { day: 'Thursday', isClosed: false, periods: [{ opens: '15:00', closes: '21:00' }] },
      { day: 'Friday', isClosed: false, periods: [{ opens: '12:00', closes: '22:00' }] },
      { day: 'Saturday', isClosed: false, periods: [{ opens: '12:00', closes: '22:00' }] },
      { day: 'Sunday', isClosed: false, periods: [{ opens: '12:00', closes: '19:00' }] },
      { day: 'Monday', isClosed: true },
      { day: 'Tuesday', isClosed: true }
    ],
    holidayExceptions: [],
    beerStyles: ['Hazy IPA', 'Fruited Sour', 'Pilsner', 'Stout'],
    amenities: ['Creek-Front Seating', 'Outdoor Patio', 'Dog Friendly', 'Kid Friendly', 'Food Trucks'],
    lastVerified: '2026-12-14',
    verificationSource: 'Official Website & Socials',
    verificationStatus: 'Verified',
    verification: {
      general: { verified: true, sourceType: 'Official Website', sourceUrl: 'https://idiombrewing.com', checkedAt: '2026-12-14', confidence: 'High' }
    },
    highlights: ['Carroll Creek Promenade Views', 'Creek-Front Outdoor Patio', 'Small-Batch Experimental Sours'],
    atmosphere: ['Walkable Urban Waterfront', 'Vibrant & Modern', 'Community Hub'],
    editorialRecommendations: [
      { category: 'beer', title: 'Carroll Creek Hazy IPA', notes: 'Juicy, tropical-forward NEIPA best enjoyed on the creek patio.' },
      { category: 'tip', title: 'Carroll Creek Stroll', notes: 'Walk the pedestrian path along Carroll Creek before or after your tasting flight.' }
    ],
    curatedContent: {
      editorNotes: 'Prime downtown location right on Carroll Creek promenade with fantastic small-batch beers.',
      curatedTags: ['Downtown Walkable', 'Waterfront Taproom', 'Must-Visit Frederick']
    },
    relatedGuides: ['frederick-historic-brews']
  },
  {
    id: 'elder-pine',
    slug: 'elder-pine-brewing-and-blending',
    name: 'Elder Pine Brewing & Blending',
    type: 'Farm Brewery',
    region: 'Capital',
    status: 'Open',
    statusUpdatedAt: '2025-06-01',
    address: '4200 Sundown Rd',
    city: 'Gaithersburg',
    county: 'Montgomery',
    state: 'MD',
    zipCode: '20882',
    phone: '240-477-8051',
    website: 'https://www.elderpine.com',
    socialLinks: {
      instagram: 'https://instagram.com/elderpinebrewing',
      facebook: 'https://facebook.com/elderpine'
    },
    coordinates: { lat: 39.2241, lng: -77.1425 },
    description: 'Nestled on an active pine farm in Montgomery County, Elder Pine blends traditional styles with modern, experimental brewing. Known for crisp lagers, hazy IPAs, and oak-aged wild ales.',
    image: 'https://images.unsplash.com/photo-1584225065152-4a1454aa3d4e?auto=format&fit=crop&q=80&w=800',
    featured: true,
    hours: [
      { day: 'Wednesday', hours: '3:00 PM - 9:00 PM' },
      { day: 'Thursday', hours: '3:00 PM - 9:00 PM' },
      { day: 'Friday', hours: '12:00 PM - 10:00 PM' },
      { day: 'Saturday', hours: '11:00 AM - 10:00 PM' },
      { day: 'Sunday', hours: '11:00 AM - 8:00 PM' },
    ],
    structuredHours: [
      { day: 'Wednesday', isClosed: false, periods: [{ opens: '15:00', closes: '21:00' }] },
      { day: 'Thursday', isClosed: false, periods: [{ opens: '15:00', closes: '21:00' }] },
      { day: 'Friday', isClosed: false, periods: [{ opens: '12:00', closes: '22:00' }] },
      { day: 'Saturday', isClosed: false, periods: [{ opens: '11:00', closes: '22:00' }] },
      { day: 'Sunday', isClosed: false, periods: [{ opens: '11:00', closes: '20:00' }] },
      { day: 'Monday', isClosed: true },
      { day: 'Tuesday', isClosed: true }
    ],
    beerStyles: ['Double IPA', 'Czech Pilsner', 'Fruited Sour', 'Lager', 'Hazy IPA', 'Wild Ale'],
    amenities: ['Dog Friendly', 'Outdoor Pine Grove', 'Food Trucks', 'Kid Friendly', 'Cans To-Go'],
    lastVerified: '2026-12-14',
    verificationSource: 'Brewery Management',
    verificationStatus: 'Verified',
    verification: {
      general: { verified: true, sourceType: 'Direct Communication', checkedAt: '2026-12-14', confidence: 'High', notes: 'Verified via representative email.' }
    }
  },
  {
    id: 'streetcar82',
    slug: 'streetcar-82-brewing-co',
    name: 'Streetcar 82 Brewing Co.',
    type: 'Microbrewery',
    region: 'Capital',
    status: 'Open',
    statusUpdatedAt: '2025-06-20',
    address: '4824 Rhode Island Ave',
    city: 'Hyattsville',
    county: "Prince George's",
    state: 'MD',
    zipCode: '20781',
    phone: '240-770-6644',
    website: 'https://www.streetcar82brewing.com',
    socialLinks: {
      instagram: 'https://instagram.com/streetcar82brewing',
      facebook: 'https://facebook.com/streetcar82'
    },
    coordinates: { lat: 38.9482, lng: -76.9405 },
    description: 'A neighborhood microbrewery situated in historic Hyattsville. Streetcar 82 is proudly Deaf-owned and operated, offering a beautiful community-focused taproom and classic Belgian and American beer styles.',
    image: 'https://images.unsplash.com/photo-1518176258769-f227c798150e?auto=format&fit=crop&q=80&w=800',
    featured: true,
    hours: [
      { day: 'Wednesday', hours: '4:00 PM - 9:00 PM' },
      { day: 'Thursday', hours: '4:00 PM - 9:00 PM' },
      { day: 'Friday', hours: '12:00 PM - 10:00 PM' },
      { day: 'Saturday', hours: '12:00 PM - 10:00 PM' },
      { day: 'Sunday', hours: '12:00 PM - 7:00 PM' },
    ],
    structuredHours: [
      { day: 'Wednesday', isClosed: false, periods: [{ opens: '16:00', closes: '21:00' }] },
      { day: 'Thursday', isClosed: false, periods: [{ opens: '16:00', closes: '21:00' }] },
      { day: 'Friday', isClosed: false, periods: [{ opens: '12:00', closes: '22:00' }] },
      { day: 'Saturday', isClosed: false, periods: [{ opens: '12:00', closes: '22:00' }] },
      { day: 'Sunday', isClosed: false, periods: [{ opens: '12:00', closes: '19:00' }] },
      { day: 'Monday', isClosed: true },
      { day: 'Tuesday', isClosed: true }
    ],
    beerStyles: ['Belgian Witbier', 'Saison', 'IPA', 'Dry Stout'],
    amenities: ['Outdoor Seating', 'Deaf-Friendly / ASL', 'Kid Friendly', 'Dog Friendly', 'Food Trucks'],
    lastVerified: '2026-12-14',
    verificationSource: 'Official Website',
    verificationStatus: 'Verified',
    verification: {
      general: { verified: true, sourceType: 'Official Website', sourceUrl: 'https://www.streetcar82brewing.com', checkedAt: '2026-12-14', confidence: 'High' }
    }
  },
  {
    id: 'franklins',
    slug: 'franklins-brewery',
    name: "Franklin's Brewery",
    type: 'Brewpub',
    region: 'Capital',
    status: 'Open',
    statusUpdatedAt: '2025-06-21',
    address: '5123 Baltimore Ave',
    city: 'Hyattsville',
    county: "Prince George's",
    state: 'MD',
    zipCode: '20781',
    phone: '301-927-2740',
    website: 'https://franklinsbrewery.com',
    socialLinks: {
      instagram: 'https://instagram.com/franklinsbrewery',
      facebook: 'https://facebook.com/franklinsbrewpub'
    },
    coordinates: { lat: 38.9525, lng: -76.9398 },
    description: "Franklin's is Prince George's County's first microbrewery and the only brewery/toy store/general store in the world! Serving up award-winning hand-crafted beers and local food in an incredibly fun, eclectic space.",
    image: 'https://images.unsplash.com/photo-1532634922-8fe0b757fb13?auto=format&fit=crop&q=80&w=800',
    featured: false,
    hours: [
      { day: 'Monday', hours: '11:00 AM - 9:30 PM' },
      { day: 'Tuesday', hours: '11:00 AM - 9:30 PM' },
      { day: 'Wednesday', hours: '11:00 AM - 9:30 PM' },
      { day: 'Thursday', hours: '11:00 AM - 9:30 PM' },
      { day: 'Friday', hours: '11:00 AM - 10:30 PM' },
      { day: 'Saturday', hours: '11:00 AM - 10:30 PM' },
      { day: 'Sunday', hours: '11:00 AM - 9:00 PM' },
    ],
    structuredHours: [
      { day: 'Monday', isClosed: false, periods: [{ opens: '11:00', closes: '21:30' }] },
      { day: 'Tuesday', isClosed: false, periods: [{ opens: '11:00', closes: '21:30' }] },
      { day: 'Wednesday', isClosed: false, periods: [{ opens: '11:30', closes: '14:00' }, { opens: '17:00', closes: '21:30' }] },
      { day: 'Thursday', isClosed: false, periods: [{ opens: '11:00', closes: '21:30' }] },
      { day: 'Friday', isClosed: false, periods: [{ opens: '11:00', closes: '22:30' }] },
      { day: 'Saturday', isClosed: false, periods: [{ opens: '11:00', closes: '22:30' }] },
      { day: 'Sunday', isClosed: false, periods: [{ opens: '11:00', closes: '21:00' }] }
    ],
    beerStyles: ['IPA', 'Stout', 'Lager', 'Porter', 'Sour'],
    amenities: ['Full Food Menu', 'General Store / Toy Shop', 'Kid Friendly', 'Tasting Flight', 'Togo Cans'],
    lastVerified: '2026-12-14',
    verificationSource: 'Brewery Management',
    verificationStatus: 'Verified',
    verification: {
      general: { verified: true, sourceType: 'Direct Communication', checkedAt: '2026-12-14', confidence: 'High' }
    }
  },
  {
    id: 'heavy-seas',
    slug: 'heavy-seas-beer',
    name: 'Heavy Seas Beer',
    type: 'Production',
    region: 'Central',
    status: 'Open',
    statusUpdatedAt: '2025-04-18',
    address: '4615 Hollins Ferry Rd',
    city: 'Halethorpe',
    county: 'Baltimore County',
    state: 'MD',
    zipCode: '21227',
    phone: '410-247-7822',
    website: 'https://www.hsbeer.com',
    socialLinks: {
      facebook: 'https://facebook.com/heavyseasbeer',
      instagram: 'https://instagram.com/heavyseasbeer',
      twitter: 'https://twitter.com/heavyseasbeer'
    },
    coordinates: { lat: 39.2256, lng: -76.6575 },
    description: 'Founded by craft pioneer Hugh Sisson, Heavy Seas is famous for its pirate-themed beers, particularly Loose Cannon IPA. Located just outside Baltimore, their taproom has been a hub for over two decades.',
    image: 'https://images.unsplash.com/photo-1569937755861-22f34e3ce88f?auto=format&fit=crop&q=80&w=800',
    featured: false,
    hours: [
      { day: 'Monday', hours: '4:00 PM - 9:00 PM' },
      { day: 'Tuesday', hours: 'Closed' },
      { day: 'Wednesday', hours: '3:00 PM - 10:00 PM' },
      { day: 'Thursday', hours: '3:00 PM - 10:00 PM' },
      { day: 'Friday', hours: '3:00 PM - 10:00 PM' },
      { day: 'Saturday', hours: '12:00 PM - 10:00 PM' },
      { day: 'Sunday', hours: '12:00 PM - 8:00 PM' },
    ],
    structuredHours: [
      { day: 'Monday', isClosed: false, periods: [{ opens: '16:00', closes: '21:00' }] },
      { day: 'Tuesday', isClosed: true },
      { day: 'Wednesday', isClosed: false, periods: [{ opens: '15:00', closes: '22:00' }] },
      { day: 'Thursday', isClosed: false, periods: [{ opens: '15:00', closes: '22:00' }] },
      { day: 'Friday', isClosed: false, periods: [{ opens: '15:00', closes: '22:00' }] },
      { day: 'Saturday', isClosed: false, periods: [{ opens: '12:00', closes: '22:00' }] },
      { day: 'Sunday', isClosed: false, periods: [{ opens: '12:00', closes: '20:00' }] }
    ],
    beerStyles: ['American IPA', 'Double IPA', 'Imperial Stout', 'English Pale Ale'],
    amenities: ['Tasting Room', 'Merchandise', 'Outdoor Seating', 'Weekly Events', 'Food Trucks'],
    lastVerified: '2026-12-22',
    verificationSource: 'Official Website',
    verificationStatus: 'Verified',
    verification: {
      general: {
        verified: true,
        sourceType: 'Official Website',
        sourceUrl: 'https://www.hsbeer.com/taproom',
        checkedAt: '2026-12-22',
        confidence: 'High'
      }
    }
  },
  {
    id: 'union-craft',
    slug: 'union-craft-brewing',
    name: 'Union Craft Brewing',
    type: 'Production',
    region: 'Central',
    status: 'Open',
    statusUpdatedAt: '2025-05-22',
    address: '1700 W 41st St',
    city: 'Baltimore',
    county: 'Baltimore City',
    state: 'MD',
    zipCode: '21211',
    phone: '410-467-0290',
    website: 'https://www.unioncraftbrewing.com',
    socialLinks: {
      instagram: 'https://instagram.com/unioncraftbrewing',
      facebook: 'https://facebook.com/unioncraftbrewing'
    },
    coordinates: { lat: 39.3371, lng: -76.6412 },
    description: 'Located at the Union Collective in Baltimore City, Union Craft is an energetic, community-oriented brewery making highly accessible, beautifully crafted beers like Duckpin Pale Ale.',
    image: 'https://images.unsplash.com/photo-1571613316887-6f8d5cbf7ef7?auto=format&fit=crop&q=80&w=800',
    featured: true,
    hours: [
      { day: 'Wednesday', hours: '4:00 PM - 9:00 PM' },
      { day: 'Thursday', hours: '4:00 PM - 9:00 PM' },
      { day: 'Friday', hours: '12:00 PM - 10:00 PM' },
      { day: 'Saturday', hours: '12:00 PM - 10:00 PM' },
      { day: 'Sunday', hours: '12:00 PM - 8:00 PM' },
    ],
    structuredHours: [
      { day: 'Wednesday', isClosed: false, periods: [{ opens: '16:00', closes: '21:00' }] },
      { day: 'Thursday', isClosed: false, periods: [{ opens: '16:00', closes: '21:00' }] },
      { day: 'Friday', isClosed: false, periods: [{ opens: '12:00', closes: '22:00' }] },
      { day: 'Saturday', isClosed: false, periods: [{ opens: '12:00', closes: '22:00' }] },
      { day: 'Sunday', isClosed: false, periods: [{ opens: '12:00', closes: '20:00' }] },
      { day: 'Monday', isClosed: true },
      { day: 'Tuesday', isClosed: true }
    ],
    beerStyles: ['Pale Ale', 'IPA', 'Altbier', 'Lager', 'Gose'],
    amenities: ['Large Beer Hall', 'Outdoor Plaza', 'Kid Friendly', 'Shared Collective Spaces', 'Food Vendors'],
    lastVerified: '2026-12-14',
    verificationSource: 'Official Website & Socials',
    verificationStatus: 'Verified',
    verification: {
      general: { verified: true, sourceType: 'Official Website', sourceUrl: 'https://www.unioncraftbrewing.com', checkedAt: '2026-12-14', confidence: 'High' }
    }
  },
  {
    id: 'peabody',
    slug: 'peabody-heights-brewery',
    name: 'Peabody Heights Brewery',
    type: 'Production',
    region: 'Central',
    status: 'Open',
    statusUpdatedAt: '2025-06-18',
    address: '401 E 30th St',
    city: 'Baltimore',
    county: 'Baltimore City',
    state: 'MD',
    zipCode: '21218',
    phone: '410-467-7837',
    website: 'https://peabodyheightsbrewery.com',
    socialLinks: {
      instagram: 'https://instagram.com/peabodyheightsbrewery',
      facebook: 'https://facebook.com/peabodyheightsbrewery'
    },
    coordinates: { lat: 39.3248, lng: -76.6111 },
    description: 'Located on the historic site of Old Oriole Park in Baltimore\'s Charles Village/Abell neighborhood, Peabody Heights is a co-op style production brewery producing delicious, community-minded craft beers and retro-themed sours.',
    image: 'https://images.unsplash.com/photo-1574096079513-d8259312b785?auto=format&fit=crop&q=80&w=800',
    featured: true,
    hours: [
      { day: 'Wednesday', hours: '4:00 PM - 9:00 PM' },
      { day: 'Thursday', hours: '4:00 PM - 9:00 PM' },
      { day: 'Friday', hours: '12:00 PM - 11:00 PM' },
      { day: 'Saturday', hours: '12:00 PM - 11:00 PM' },
      { day: 'Sunday', hours: '12:00 PM - 8:00 PM' },
    ],
    structuredHours: [
      { day: 'Wednesday', isClosed: false, periods: [{ opens: '16:00', closes: '21:00' }] },
      { day: 'Thursday', isClosed: false, periods: [{ opens: '16:00', closes: '21:00' }] },
      { day: 'Friday', isClosed: false, periods: [{ opens: '12:00', closes: '23:00' }] },
      { day: 'Saturday', isClosed: false, periods: [{ opens: '12:00', closes: '23:00' }] },
      { day: 'Sunday', isClosed: false, periods: [{ opens: '12:00', closes: '20:00' }] },
      { day: 'Monday', isClosed: true },
      { day: 'Tuesday', isClosed: true }
    ],
    beerStyles: ['IPA', 'Lager', 'Sour', 'Stout', 'Pilsner'],
    amenities: ['Tasting Room', 'Spacious Beer Garden', 'Kid Friendly', 'Arcade Games', 'Historic Memorabilia'],
    lastVerified: '2026-12-14',
    verificationSource: 'Official Website',
    verificationStatus: 'Verified',
    verification: {
      general: { verified: true, sourceType: 'Official Website', sourceUrl: 'https://peabodyheightsbrewery.com', checkedAt: '2026-12-14', confidence: 'High' }
    }
  },
  {
    id: 'cushwa',
    slug: 'cushwa-brewing-company',
    name: 'Cushwa Brewing Company',
    type: 'Microbrewery',
    region: 'Western',
    status: 'Seasonal',
    statusUpdatedAt: '2025-06-03',
    statusNotes: 'Hours change during peak summer and winter seasons. Check socials for announcements.',
    address: '10212 Governor Lane Blvd',
    city: 'Williamsport',
    county: 'Washington',
    state: 'MD',
    zipCode: '21795',
    phone: '301-223-9840',
    website: 'https://cushwabrewing.com',
    socialLinks: {
      instagram: 'https://instagram.com/cushwabrewing',
      facebook: 'https://facebook.com/cushwabrewing'
    },
    coordinates: { lat: 39.5985, lng: -77.8185 },
    description: 'Located in historical Williamsport, Maryland, near the C&O Canal, Cushwa has garnered a national reputation for stellar IPAs, thick fruited sours, and incredibly clean lagers.',
    image: 'https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&q=80&w=800',
    featured: false,
    hours: [
      { day: 'Tuesday', hours: '3:00 PM - 9:00 PM' },
      { day: 'Wednesday', hours: '3:00 PM - 9:00 PM' },
      { day: 'Thursday', hours: '11:00 AM - 10:00 PM' },
      { day: 'Friday', hours: '11:00 AM - 10:00 PM' },
      { day: 'Saturday', hours: '11:00 AM - 10:00 PM' },
      { day: 'Sunday', hours: '11:00 AM - 8:00 PM' },
    ],
    structuredHours: [
      { day: 'Tuesday', isClosed: false, periods: [{ opens: '15:00', closes: '21:00' }] },
      { day: 'Wednesday', isClosed: false, periods: [{ opens: '15:00', closes: '21:00' }] },
      { day: 'Thursday', isClosed: false, periods: [{ opens: '11:00', closes: '22:00' }] },
      { day: 'Friday', isClosed: false, periods: [{ opens: '11:00', closes: '22:00' }] },
      { day: 'Saturday', isClosed: false, periods: [{ opens: '11:00', closes: '22:00' }] },
      { day: 'Sunday', isClosed: false, periods: [{ opens: '11:00', closes: '20:00' }] },
      { day: 'Monday', isClosed: true }
    ],
    beerStyles: ['Hazy IPA', 'Pilsner', 'Fruited Sour', 'Stout', 'Lager'],
    amenities: ['Pizza Kitchen', 'C&O Canal Proximity', 'Outdoor Seating', 'Tasting Room'],
    lastVerified: '2026-12-14',
    verificationSource: 'Outdated Info Alert',
    verificationStatus: 'Needs Review',
    verification: {
      general: { verified: false, sourceType: 'Community Report', checkedAt: '2026-12-14', confidence: 'Medium', notes: 'Community members flagged hours changed.' }
    }
  },
  {
    id: 'burley-oak',
    slug: 'burley-oak-brewing-company',
    name: 'Burley Oak Brewing Company',
    type: 'Microbrewery',
    region: 'Eastern Shore',
    status: 'Open',
    statusUpdatedAt: '2025-05-15',
    address: '10016 Old Ocean City Blvd',
    city: 'Berlin',
    county: 'Worcester',
    state: 'MD',
    zipCode: '21811',
    phone: '410-641-2622',
    website: 'https://burleyoak.com',
    socialLinks: {
      instagram: 'https://instagram.com/burleyoak',
      facebook: 'https://facebook.com/burleyoak'
    },
    coordinates: { lat: 38.3228, lng: -75.2215 },
    description: 'Situated in the charming town of Berlin, Maryland near Ocean City, Burley Oak is internationally known for its legendary "J.R.E.A.M." sour series and its deep commitment to sustainable, local ingredients.',
    image: 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?auto=format&fit=crop&q=80&w=800',
    featured: true,
    hours: [
      { day: 'Monday', hours: '11:00 AM - 11:00 PM' },
      { day: 'Tuesday', hours: '11:00 AM - 11:00 PM' },
      { day: 'Wednesday', hours: '11:00 AM - 11:00 PM' },
      { day: 'Thursday', hours: '11:00 AM - 11:00 PM' },
      { day: 'Friday', hours: '11:00 AM - Midnight' },
      { day: 'Saturday', hours: '11:00 AM - Midnight' },
      { day: 'Sunday', hours: '11:00 AM - 10:00 PM' },
    ],
    structuredHours: [
      { day: 'Monday', isClosed: false, periods: [{ opens: '11:00', closes: '23:00' }] },
      { day: 'Tuesday', isClosed: false, periods: [{ opens: '11:00', closes: '23:00' }] },
      { day: 'Wednesday', isClosed: false, periods: [{ opens: '11:00', closes: '23:00' }] },
      { day: 'Thursday', isClosed: false, periods: [{ opens: '11:00', closes: '23:00' }] },
      { day: 'Friday', isClosed: false, periods: [{ opens: '11:00', closes: '23:59' }] },
      { day: 'Saturday', isClosed: false, periods: [{ opens: '11:00', closes: '23:59' }] },
      { day: 'Sunday', isClosed: false, periods: [{ opens: '11:00', closes: '22:00' }] }
    ],
    beerStyles: ['American Pilsner', 'Fruited Sour', 'IPA', 'Lager', 'Stout'],
    amenities: ['Live Music', 'Rustic Taproom', 'Outdoor Patio', 'Sustainable Focus', 'Local Taproom Specials'],
    lastVerified: '2026-12-14',
    verificationSource: 'Brewery Representative',
    verificationStatus: 'Verified',
    verification: {
      general: { verified: true, sourceType: 'Direct Communication', checkedAt: '2026-12-14', confidence: 'High' }
    }
  },
  {
    id: 'calvert-brewing',
    slug: 'calvert-brewing-company',
    name: 'Calvert Brewing Company',
    type: 'Production',
    region: 'Southern',
    status: 'Opening soon',
    statusUpdatedAt: '2025-04-30',
    statusNotes: 'Undergoing taproom renovations. Grand reopening next month!',
    address: '15850 Commerce Ct',
    city: 'Upper Marlboro',
    county: "Prince George's",
    state: 'MD',
    zipCode: '20774',
    phone: '240-245-4609',
    website: 'https://www.calvertbrewingcompany.com',
    socialLinks: {
      instagram: 'https://instagram.com/calvertbrewing',
      facebook: 'https://facebook.com/calvertbrewing'
    },
    coordinates: { lat: 38.8950, lng: -76.7325 },
    description: "Calvert Brewing is one of Southern Maryland's premiere production facilities. They balance consistent, reliable flagships with a rotation of fun, seasonal releases inside an expansive beer garden.",
    image: 'https://images.unsplash.com/photo-1720694924759-2a2daaa98987?auto=format&fit=crop&q=80&w=800',
    featured: false,
    hours: [
      { day: 'Thursday', hours: '4:00 PM - 9:00 PM' },
      { day: 'Friday', hours: '3:00 PM - 10:00 PM' },
      { day: 'Saturday', hours: '12:00 PM - 10:00 PM' },
      { day: 'Sunday', hours: '1:00 PM - 7:00 PM' },
    ],
    structuredHours: [
      { day: 'Thursday', isClosed: false, periods: [{ opens: '16:00', closes: '21:00' }] },
      { day: 'Friday', isClosed: false, periods: [{ opens: '15:00', closes: '22:00' }] },
      { day: 'Saturday', isClosed: false, periods: [{ opens: '12:00', closes: '22:00' }] },
      { day: 'Sunday', isClosed: false, periods: [{ opens: '13:00', closes: '19:00' }] },
      { day: 'Monday', isClosed: true },
      { day: 'Tuesday', isClosed: true },
      { day: 'Wednesday', isClosed: true }
    ],
    beerStyles: ['IPA', 'Amber Ale', 'Spiced Ale', 'Lager', 'Stout'],
    amenities: ['Spacious Taproom', 'Food Trucks', 'Trivia Nights', 'Huge Outdoor Seating Area'],
    lastVerified: '2026-12-14',
    verificationSource: 'Community Submission Forum',
    verificationStatus: 'Community Submitted',
    verification: {
      general: { verified: true, sourceType: 'Community Report', checkedAt: '2026-12-14', confidence: 'Medium' }
    }
  }
];

export const canonicalBreweries: Brewery[] = [...curatedBreweries, ...directoryBreweries];

/** @deprecated Use canonicalBreweries. Kept for compatibility with older imports. */
export const mockBreweries = canonicalBreweries;

export const mockTrails: BeerTrail[] = [
  {
    id: 'downtown-frederick-taproom-walk',
    slug: 'downtown-frederick-taproom-walk',
    name: 'Downtown Frederick Taproom Walk',
    description: 'A scenic, highly walkable downtown route linking Frederick\'s premier taprooms along Carroll Creek Linear Park and historic Market Street. Stroll through historic districts, sip small-batch craft brews on waterfront patios, and discover artisanal local eateries.',
    region: 'Central',
    trailType: 'walkable_loop',
    categories: ['Walkable Loop', 'Downtown District', 'Urban Trail'],
    distance: '0.9 miles',
    duration: '2-3 Hours',
    image: 'https://images.unsplash.com/photo-1574096079513-d8259312b785?auto=format&fit=crop&q=80&w=800',
    highlight: 'Walk the picturesque Carroll Creek promenade between creek-front taproom patios and historic downtown Frederick sites.',
    highlights: [
      'Picturesque stroll along Carroll Creek Linear Park promenade',
      'Creek-front patio sours and IPAs at Idiom Brewing Co.',
      'Historic warehouse ales and local Maryland malt lagers at Monocacy Brewing',
      'Ralph Steadman label art and flagship IPAs at Flying Dog',
    ],
    stops: [
      {
        order: 1,
        brewery: canonicalBreweries.find(b => b.id === 'idiom-brewing')!,
        isOptional: false,
        notes: 'Start your downtown walking loop along the Carroll Creek promenade. Enjoy creek-front outdoor patio seating and fresh hazy IPAs.',
        highlight: 'Creek-Front Patio & Small-Batch IPAs',
        recommendedDuration: '1 Hour',
        attractions: ['Carroll Creek Promenade', 'Community Bridge Mural'],
      },
      {
        order: 2,
        brewery: canonicalBreweries.find(b => b.id === 'monocacy')!,
        isOptional: false,
        notes: 'A brief, pleasant walk north along historic Market Street leads to this converted historic warehouse brewhouse.',
        highlight: 'Local Maryland Ingredients & Historic Warehouse',
        recommendedDuration: '1 - 1.5 Hours',
        attractions: ['Historic Downtown Market Street', 'Delaplaine Arts Center'],
      },
      {
        order: 3,
        brewery: canonicalBreweries.find(b => b.id === 'flying-dog')!,
        isOptional: false,
        notes: 'Complete your Frederick taproom tour with iconic Maryland craft releases, experimental small-batch beers, and Ralph Steadman art prints.',
        highlight: 'Ralph Steadman Art & Flagship Ales',
        recommendedDuration: '1 Hour',
        attractions: ['Frederick Historic District', 'Shops at Patrick Street'],
      },
    ],
    breweries: [
      canonicalBreweries.find(b => b.id === 'idiom-brewing')!,
      canonicalBreweries.find(b => b.id === 'monocacy')!,
      canonicalBreweries.find(b => b.id === 'flying-dog')!,
    ],
    nearbyAttractions: [
      'Carroll Creek Linear Park',
      'Community Bridge Mural',
      'Delaplaine Arts Center',
      'Historic Downtown Market Street',
    ],
    difficulty: 'Easy',
    notes: 'A 100% walkable urban loop along paved pedestrian pathways and historic city sidewalks. Excellent for afternoon or evening strolls.',
  },
  {
    id: 'frederick-beer-adventure',
    slug: 'frederick-beer-adventure',
    name: 'Frederick City Beer Trail',
    description: 'Embark on an exciting journey through Frederick\'s historic streets and industrial hubs. These outstanding breweries are situated just minutes apart in Frederick, making for a seamless, ultra-local craft adventure with a gorgeous mountain backdrop.',
    region: 'Central',
    trailType: 'regional_trail',
    categories: ['Regional County Trail', 'Mountain Views'],
    distance: '6 miles',
    duration: 'Half Day',
    image: 'https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&q=80&w=800',
    highlight: 'Sip bold IPAs at Flying Dog\'s legendary tasting room, tour Monocacy\'s historic warehouse brewhouse, and finish downtown at Attaboy Beer.',
    highlights: [
      'Sip bold IPAs at Flying Dog\'s legendary tasting room',
      'Experience Monocacy\'s historic warehouse brewery tour',
      'Downtown patio pours and rotating food trucks at Attaboy Beer',
    ],
    stops: [
      {
        order: 1,
        brewery: canonicalBreweries.find(b => b.id === 'flying-dog')!,
        isOptional: false,
        notes: 'Start early to secure outdoor patio seating and view Ralph Steadman art prints.',
        highlight: 'Ralph Steadman Label Art & Flagship IPAs',
        recommendedDuration: '1.5 - 2 Hours',
        attractions: ['Wedgewood Village', 'Ballenger Creek Park'],
      },
      {
        order: 2,
        brewery: canonicalBreweries.find(b => b.id === 'monocacy')!,
        isOptional: false,
        notes: 'Tour the historic warehouse facility and enjoy local Maryland-sourced malt beers.',
        highlight: 'Historic Warehouse Brewhouse & Local Ingredients',
        recommendedDuration: '1 - 1.5 Hours',
        attractions: ['Monocacy National Battlefield'],
      },
      {
        order: 3,
        brewery: canonicalBreweries.find(b => b.id === 'attaboy-beer')!,
        isOptional: false,
        notes: 'Finish downtown at Attaboy Beer, a neighborhood taproom with outdoor seating, rotating food trucks, and a family-friendly patio near Carroll Creek.',
        highlight: 'Downtown Patio & Rotating Food Trucks',
        recommendedDuration: '1 - 1.5 Hours',
        attractions: ['Carroll Creek Linear Park', 'Baker Park'],
      },
    ],
    breweries: [
      canonicalBreweries.find(b => b.id === 'flying-dog')!,
      canonicalBreweries.find(b => b.id === 'monocacy')!,
      canonicalBreweries.find(b => b.id === 'attaboy-beer')!
    ],
    nearbyAttractions: [
      'Historic Downtown Frederick',
      'Carroll Creek Linear Park',
      'Monocacy National Battlefield',
      'Baker Park'
    ],
    difficulty: 'Easy',
    notes: 'A compact, highly accessible itinerary in historic Frederick. Rideshares or designated drivers recommended between stops.',
  },
  {
    id: 'hyattsville-beer-trail',
    slug: 'hyattsville-beer-trail',
    name: 'Hyattsville & Route 1 Corridor Trail',
    description: 'A neighborhood craft beer trail in Prince George\'s county, connecting close-knit community taprooms just a block or two apart along the historic Route 1 corridor. Extremely bike and pedestrian-friendly.',
    region: 'Capital',
    trailType: 'walkable_loop',
    categories: ['Walkable Loop', 'Downtown District', 'Deaf-Friendly'],
    distance: '1.5 miles',
    duration: '3-4 Hours',
    image: 'https://images.unsplash.com/photo-1569937755861-22f34e3ce88f?auto=format&fit=crop&q=80&w=800',
    highlight: 'Walk or bike between Prince George\'s first microbrewery, a Deaf-owned neighbourhood taproom, and the Riverdale Park beer hall at Denizens.',
    highlights: [
      'Walk between Prince George\'s first microbrewery and a vibrant Deaf-owned neighbourhood taproom',
      'Riverdale Park dining and a spacious taproom at Denizens Brewing',
    ],
    stops: [
      {
        order: 1,
        brewery: canonicalBreweries.find(b => b.id === 'streetcar82')!,
        isOptional: false,
        notes: 'A vibrant Deaf-owned microbrewery with an inviting neighborhood patio.',
        highlight: 'Belgian Witbiers & Community ASL atmosphere',
        recommendedDuration: '1 - 1.5 Hours',
        attractions: ['Hyattsville Arts District'],
      },
      {
        order: 2,
        brewery: canonicalBreweries.find(b => b.id === 'franklins')!,
        isOptional: false,
        notes: 'Combine craft beer, artisanal food, and vintage toy store shopping in one spot!',
        highlight: 'Brewpub Dinner & Vintage General Store',
        recommendedDuration: '1.5 - 2 Hours',
        attractions: ['Anacostia River Trail'],
      },
      {
        order: 3,
        brewery: canonicalBreweries.find(b => b.id === 'denizens-brewing')!,
        isOptional: false,
        notes: 'Walk or bike north to Riverdale Park for Denizens Brewing, a spacious taproom with a full dining menu and a relaxed neighborhood crowd.',
        highlight: 'Riverdale Park Taproom & Full Dining Menu',
        recommendedDuration: '1.5 - 2 Hours',
        attractions: ['Riverdale Park Station', 'Northwestern High School Mural'],
      },
    ],
    breweries: [
      canonicalBreweries.find(b => b.id === 'streetcar82')!,
      canonicalBreweries.find(b => b.id === 'franklins')!,
      canonicalBreweries.find(b => b.id === 'denizens-brewing')!
    ],
    nearbyAttractions: [
      'Hyattsville Arts District',
      'Anacostia River Trail',
      'University of Maryland Campus',
      'Riverdale Park Station'
    ],
    difficulty: 'Easy',
    notes: 'Extremely walkable and bike-friendly Route 1 corridor itinerary, with a short riverside ride north to Riverdale Park.',
  },
  {
    id: 'baltimore-craft-loop',
    slug: 'baltimore-craft-loop',
    name: 'Baltimore Craft Brewery Loop',
    description: 'Pair Baltimore\'s industrial history with world-class local brewing. These outstanding urban craft breweries are located in the heart of Baltimore City, just a short Uber or bike ride apart.',
    region: 'Central',
    trailType: 'downtown_district',
    categories: ['Downtown District', 'Urban Trail'],
    distance: '2.1 miles',
    duration: '4-5 Hours',
    image: 'https://images.unsplash.com/photo-1571613316887-6f8d5cbf7ef7?auto=format&fit=crop&q=80&w=800',
    highlight: 'Enjoy fresh Duckpin Pale Ale in the Union Collective and retro sours on the historic Old Oriole Park site at Peabody Heights.',
    highlights: [
      'Fresh Duckpin Pale Ale at Union Collective',
      'Retro sours on the historic Old Oriole Park site at Peabody Heights',
    ],
    stops: [
      {
        order: 1,
        brewery: canonicalBreweries.find(b => b.id === 'union-craft')!,
        isOptional: false,
        notes: 'Anchor spot at Union Collective featuring wide open seating and local artisanal food vendors.',
        highlight: 'Duckpin Pale Ale & Union Collective Plaza',
        recommendedDuration: '1.5 - 2 Hours',
        attractions: ['The Union Collective'],
      },
      {
        order: 2,
        brewery: canonicalBreweries.find(b => b.id === 'peabody')!,
        isOptional: false,
        notes: 'Co-op production brewery situated on the historic site of Old Oriole Park.',
        highlight: 'Retro Sours & Historic Baseball Site',
        recommendedDuration: '1.5 - 2 Hours',
        attractions: ['Charles Village Historic District'],
      },
      {
        order: 3,
        brewery: canonicalBreweries.find(b => b.id === 'heavy-seas')!,
        isOptional: true,
        notes: 'Optional detour stop just outside the city for pirate-themed Loose Cannon IPAs.',
        highlight: 'Loose Cannon IPA & Pirate Legend Taproom',
        recommendedDuration: '1 Hour',
        attractions: ['BWI Trail'],
      },
    ],
    breweries: [
      canonicalBreweries.find(b => b.id === 'union-craft')!,
      canonicalBreweries.find(b => b.id === 'peabody')!,
      canonicalBreweries.find(b => b.id === 'heavy-seas')!
    ],
    nearbyAttractions: [
      'The Union Collective',
      'Charles Village Historic District',
      'Johns Hopkins University Campus'
    ],
    difficulty: 'Easy',
    notes: 'Short rideshare or bike trip connecting Baltimore City\'s finest urban microbreweries.',
  },
  {
    id: 'western-maryland-canal-mountain-trail',
    slug: 'western-maryland-canal-mountain-trail',
    name: 'Western Maryland Canal & Mountain Trail',
    description: 'Follow the old C&O Canal corridor from Williamsport into the Appalachian ridges of Washington and Allegany counties. This full-day drive pairs a canal-side brewhouse with a Civil War-era taproom, a working farm brewery, and a mountain farm taproom on the road to Cumberland.',
    region: 'Western',
    trailType: 'scenic_drive',
    categories: ['Scenic Drive', 'Regional County Trail', 'Farm Breweries'],
    distance: '78 miles',
    duration: 'Full Day',
    image: 'https://images.unsplash.com/photo-1720694924759-2a2daaa98987?auto=format&fit=crop&q=80&w=800',
    highlight: 'Trace the C&O Canal from Williamsport to Cumberland, with stops at a canal-side brewhouse, a Hagerstown taproom, a working farm brewery, and a 100-acre mountain farm.',
    highlights: [
      'Canal-side lagers and fruited sours at Cushwa Brewing in Williamsport',
      'Civil War heritage and easy-drinking ales at Antietam Brewery in Hagerstown',
      'Estate-grown grain, hops, and fruit at Upper Stem Brewery',
      'A 100-acre farm taproom with live music on the road to Cumberland',
    ],
    stops: [
      {
        order: 1,
        brewery: canonicalBreweries.find(b => b.id === 'cushwa')!,
        isOptional: false,
        notes: 'Start beside the C&O Canal in Williamsport, where Cushwa pours clean lagers, hazy IPAs, and thick fruited sours. Fill a growler before heading west.',
        highlight: 'Canal-Side Lagers & Fruited Sours',
        recommendedDuration: '1 - 1.5 Hours',
        attractions: ['C&O Canal National Historical Park', 'Williamsport Town Museum'],
      },
      {
        order: 2,
        brewery: canonicalBreweries.find(b => b.id === 'antietam-brewery')!,
        isOptional: false,
        notes: 'Continue to Hagerstown for a taproom stop near Antietam National Battlefield. Request a brewery tour and sample the year-round lineup.',
        highlight: 'Civil War Heritage & Brewery Tours',
        recommendedDuration: '1 - 1.5 Hours',
        attractions: ['Antietam National Battlefield', 'Hagerstown City Park'],
      },
      {
        order: 3,
        brewery: canonicalBreweries.find(b => b.id === 'upper-stem-brewery')!,
        isOptional: false,
        notes: 'Head northeast of Hagerstown to this Maryland farm brewery, where the estate grows the grain, hops, herbs, and fruit used in the beer. Grab a seat indoors or outdoors.',
        highlight: 'Estate-Grown Farm Brewery',
        recommendedDuration: '1 - 1.5 Hours',
        attractions: ['Hagerstown Premium Outlets', 'South Mountain State Park'],
      },
      {
        order: 4,
        brewery: canonicalBreweries.find(b => b.id === '1812-brewery')!,
        isOptional: false,
        notes: 'Finish the day on the road to Cumberland at 1812 Brewery, a 100-acre farm with a patio, live music, food truck nights, and a playground for the kids.',
        highlight: '100-Acre Farm Taproom & Live Music',
        recommendedDuration: '1.5 - 2 Hours',
        attractions: ['Rocky Gap State Park', 'Great Allegheny Passage'],
      },
    ],
    breweries: [
      canonicalBreweries.find(b => b.id === 'cushwa')!,
      canonicalBreweries.find(b => b.id === 'antietam-brewery')!,
      canonicalBreweries.find(b => b.id === 'upper-stem-brewery')!,
      canonicalBreweries.find(b => b.id === '1812-brewery')!,
    ],
    nearbyAttractions: [
      'C&O Canal National Historical Park',
      'Antietam National Battlefield',
      'South Mountain State Park',
      'Rocky Gap State Park',
      'Great Allegheny Passage',
    ],
    difficulty: 'Moderate',
    notes: 'A long but straightforward drive on I-70 and I-68. Plan a designated driver or an overnight stay in Cumberland, and confirm each taproom schedule before setting out.',
  },
  {
    id: 'eastern-shore-farm-coast-trail',
    slug: 'eastern-shore-farm-coast-trail',
    name: 'Eastern Shore Farm & Coast Trail',
    description: 'Cross the Chesapeake and link Cambridge, Salisbury, and Berlin on one relaxed Eastern Shore drive. The route moves from a lively Cambridge brewpub to a Salisbury production brewery, then finishes among Berlin farm breweries a short hop from Ocean City.',
    region: 'Eastern Shore',
    trailType: 'scenic_drive',
    categories: ['Scenic Drive', 'Regional County Trail', 'Farm Breweries'],
    distance: '82 miles',
    duration: 'Full Day',
    image: 'https://images.unsplash.com/photo-1649798510566-4a52cd4fe463?auto=format&fit=crop&q=80&w=800',
    highlight: 'Pair a Cambridge brewpub, a Salisbury production brewery, and two Berlin farm breweries with the rivers, farms, and beaches of Maryland\'s Eastern Shore.',
    highlights: [
      'Live music and a full food menu at RAR Brewing in Cambridge',
      'Tasting room, restaurant, and daily tours at Evolution Craft Brewing',
      'Farmhouse ales and outdoor seating at Sinepuxent Brewing',
      'The J.R.E.A.M. sour series at Burley Oak in Berlin',
    ],
    stops: [
      {
        order: 1,
        brewery: canonicalBreweries.find(b => b.id === 'rar-brewing')!,
        isOptional: false,
        notes: 'Begin in Cambridge at RAR Brewing, a downtown taproom with a full food menu and live music. It is a comfortable first stop after crossing the Bay Bridge.',
        highlight: 'Downtown Brewpub & Live Music',
        recommendedDuration: '1.5 - 2 Hours',
        attractions: ['Harriet Tubman Underground Railroad Visitor Center', 'Blackwater National Wildlife Refuge'],
      },
      {
        order: 2,
        brewery: canonicalBreweries.find(b => b.id === 'evolution-craft-brewing')!,
        isOptional: false,
        notes: 'Drive south to Salisbury for the Evolution public house. Take a brewery tour, then settle in for a full restaurant meal alongside the core lineup.',
        highlight: 'Production Brewery, Restaurant & Daily Tours',
        recommendedDuration: '1.5 - 2 Hours',
        attractions: ['Salisbury Zoo', 'Ward Museum of Wildfowl Art'],
      },
      {
        order: 3,
        brewery: canonicalBreweries.find(b => b.id === 'sinepuxent-brewing-company')!,
        isOptional: false,
        notes: 'Continue east to Berlin and this farm brewery just outside town. Look for farmhouse ales, IPAs, and pilsners, plus live music and outdoor seating on select days.',
        highlight: 'Farmhouse Ales & Outdoor Seating',
        recommendedDuration: '1 - 1.5 Hours',
        attractions: ['Berlin Commercial Historic District', 'Assateague Island National Seashore'],
      },
      {
        order: 4,
        brewery: canonicalBreweries.find(b => b.id === 'burley-oak')!,
        isOptional: false,
        notes: 'Finish in downtown Berlin at Burley Oak, the region\'s best-known farm brewery. Check the release schedule for the J.R.E.A.M. sour series before you arrive.',
        highlight: 'J.R.E.A.M. Sours & Rustic Taproom',
        recommendedDuration: '1.5 - 2 Hours',
        attractions: ['Ocean City Boardwalk', 'Assateague Island National Seashore'],
      },
    ],
    breweries: [
      canonicalBreweries.find(b => b.id === 'rar-brewing')!,
      canonicalBreweries.find(b => b.id === 'evolution-craft-brewing')!,
      canonicalBreweries.find(b => b.id === 'sinepuxent-brewing-company')!,
      canonicalBreweries.find(b => b.id === 'burley-oak')!,
    ],
    nearbyAttractions: [
      'Harriet Tubman Underground Railroad Visitor Center',
      'Blackwater National Wildlife Refuge',
      'Salisbury Zoo',
      'Berlin Commercial Historic District',
      'Assateague Island National Seashore',
      'Ocean City Boardwalk',
    ],
    difficulty: 'Easy',
    notes: 'Flat, easy driving on US-50 and US-113. Summer beach traffic can slow the Berlin and Ocean City stretch, so start early and use a designated driver.',
  }
];

export const mockGuides: TravelGuide[] = [
  {
    slug: 'beers-of-eastern-shore',
    title: 'A Weekend Beer Guide to Maryland\'s Eastern Shore',
    guideType: 'regional_guide',
    description: 'Sun, sand, and sours! Discover how to pair a perfect coastal getaway with the brewing community of Maryland\'s Eastern Shore, from Cambridge and Salisbury to the farm breweries of Berlin and the boardwalk of Ocean City.',
    author: 'Maryland Explorer',
    publishDate: 'May 14, 2025',
    region: 'Eastern Shore',
    county: 'Worcester',
    categories: ['Day Trips', 'Waterfront Breweries', 'Fruited Sours'],
    image: 'https://images.unsplash.com/photo-1532634922-8fe0b757fb13?auto=format&fit=crop&q=80&w=800',
    recommendedStops: [
      canonicalBreweries.find(b => b.id === 'rar-brewing')!,
      canonicalBreweries.find(b => b.id === 'evolution-craft-brewing')!,
      canonicalBreweries.find(b => b.id === 'sinepuxent-brewing-company')!,
      canonicalBreweries.find(b => b.id === 'burley-oak')!
    ],
    relatedTrails: [
      mockTrails.find(t => t.id === 'eastern-shore-farm-coast-trail')!
    ],
    tips: [
      'Start in Cambridge at RAR Brewing, then follow US-50 east to Salisbury and Berlin. The drive is flat and easy, but the distances add up.',
      'Check the taproom releases ahead of time: the J.R.E.A.M. sour series at Burley Oak is highly coveted and can sell out early.',
      'Always have a designated driver or use rideshare services when traveling between Berlin and Ocean City.'
    ],
    seo: {
      metaTitle: 'Maryland Eastern Shore Craft Beer & Beach Weekend Guide',
      metaDescription: 'Explore the best coastal breweries, taprooms, and seaside sights from Cambridge and Salisbury to Berlin on Maryland\'s Eastern Shore.',
      keywords: ['Eastern Shore Breweries', 'RAR Brewing', 'Evolution Craft Brewing', 'Sinepuxent Brewing', 'Burley Oak', 'Ocean City Beer', 'Maryland Craft Beer'],
      noIndex: false,
    },
    content: `
      <p>Maryland's Eastern Shore is famous for its blue crabs, sandy beaches, and relaxed, slow-paced lifestyle. But over the last decade, it has also quietly transformed into an international beacon for craft beer lovers.</p>

      <h2>Cambridge: RAR Brewing</h2>
      <p>Start your weekend in Cambridge at <a href="/breweries/rar-brewing">RAR Brewing</a>, a downtown taproom with a full food menu, live music, and an easygoing neighborhood feel. It is a natural first stop after the drive across the Chesapeake.</p>

      <h2>Salisbury: Evolution Craft Brewing</h2>
      <p>Continue south to Salisbury, where <a href="/breweries/evolution-craft-brewing-company">Evolution Craft Brewing Company</a> combines a tasting room, a full restaurant, and brewery tours. Order a flight of Primal Pale Ale, Exile ESB, Lucky 7 Porter, Lot No. 3 IPA, and Rise Up Stout to taste the core lineup.</p>

      <h2>Berlin: Sinepuxent and Burley Oak</h2>
      <p>Head east to Berlin, voted "America's Coolest Small Town," and stop at <a href="/breweries/sinepuxent-brewing-company">Sinepuxent Brewing Company</a> for farmhouse ales, IPAs, and pilsners with outdoor seating. Finish downtown at <a href="/breweries/burley-oak-brewing-company">Burley Oak Brewing Company</a>, the region's best-known farm brewery and the source of the coveted J.R.E.A.M. sour series.</p>

      <h2>Beaches and Beyond</h2>
      <p>After sampling the local drafts, make your way to the coast. Ocean City offers miles of clean beaches and a world-renowned boardwalk. The sea air pairs perfectly with Maryland's crisp craft pilsners and fruity ales. It makes for an unbeatable weekend escape.</p>
    `
  },
  {
    slug: 'frederick-historic-brews',
    title: 'Historic Sips: Touring Frederick\'s Industrial Breweries',
    guideType: 'brewery_guide',
    description: 'Dive deep into the rich historic and industrial craft beer hub of Frederick, MD. Home to massive production spaces, a converted warehouse brewhouse, a downtown patio, and amazing mountain vistas.',
    author: 'Brewmaster Pete',
    publishDate: 'June 2, 2025',
    region: 'Central',
    county: 'Frederick',
    categories: ['Historic Taprooms', 'IPAs & Ales', 'Mountain Views'],
    image: 'https://images.unsplash.com/photo-1569937755861-22f34e3ce88f?auto=format&fit=crop&q=80&w=800',
    recommendedStops: [
      canonicalBreweries.find(b => b.id === 'flying-dog')!,
      canonicalBreweries.find(b => b.id === 'monocacy')!,
      canonicalBreweries.find(b => b.id === 'attaboy-beer')!
    ],
    relatedTrails: [
      mockTrails.find(t => t.id === 'frederick-beer-adventure')!
    ],
    tips: [
      'Bring your hiking shoes—Frederick is flanked by beautiful state parks like Catoctin Mountain and Sugarloaf, perfect for pre-beer adventures.',
      'Frederick\'s historic downtown is highly walkable with unique restaurants, boutiques, and historic buildings along Carroll Creek.'
    ],
    seo: {
      metaTitle: 'Frederick Maryland Craft Brewery Tour Guide',
      metaDescription: 'Discover historic taprooms, craft beer tours, and mountain scenery in Frederick, MD.',
      keywords: ['Frederick Breweries', 'Flying Dog Brewery', 'Monocacy Brewing', 'Attaboy Beer', 'Frederick Beer Trail'],
    },
    content: `
      <p>Frederick, Maryland holds a legendary place in East Coast brewing history. It blends a gorgeous, historic downtown canal with expansive industrial facilities that supply delicious beer across the entire Mid-Atlantic.</p>

      <h2>The Giants of Frederick</h2>
      <p>Flying Dog Brewery stands as an imposing, beloved anchor of this community. Step into their Wedgewood tasting room to see walls decorated with original Ralph Steadman paintings, and experience their highly experimental small-batch beers alongside classic offerings like Raging Bitch IPA.</p>

      <h2>Heading West to Monocacy</h2>
      <p>A short drive takes you to Monocacy Brewing. Monocacy is situated inside a beautifully converted historic warehouse building, producing crisp beers using locally grown Maryland hops and malts.</p>

      <h2>Downtown at Attaboy Beer</h2>
      <p>Finish the loop at <a href="/breweries/attaboy-beer">Attaboy Beer</a>, a neighborhood taproom near Carroll Creek with outdoor seating, rotating food trucks, and a family-friendly patio.</p>
    `
  },
  {
    slug: 'capital-route-1-craft-road-trip',
    title: 'Capital Region Craft Road Trip: Route 1 & Hyattsville',
    guideType: 'trip_planning',
    description: 'Plan an unforgettable 1-day craft beer road trip through Maryland\'s Capital Region along historic Route 1, featuring Deaf-owned microbreweries, retro toy-store brewpubs, and the Riverdale Park taproom at Denizens.',
    author: 'Elena Rostova',
    publishDate: 'July 10, 2025',
    region: 'Capital',
    county: "Prince George's",
    categories: ['Road Trips', 'Urban Trails', 'Deaf-Friendly'],
    image: 'https://images.unsplash.com/photo-1518176258769-f227c798150e?auto=format&fit=crop&q=80&w=800',
    recommendedStops: [
      canonicalBreweries.find(b => b.id === 'streetcar82')!,
      canonicalBreweries.find(b => b.id === 'franklins')!,
      canonicalBreweries.find(b => b.id === 'denizens-brewing')!
    ],
    relatedTrails: [
      mockTrails.find(t => t.id === 'hyattsville-beer-trail')!
    ],
    tips: [
      'Take advantage of the Anacostia River Trail bike paths for an eco-friendly craft tour.',
      'Franklin\'s offers a full dinner menu and an incredible general store—save time to browse vintage toys and local hot sauces!',
      'Denizens in Riverdale Park has a full dining menu, so plan this stop around a meal rather than a quick tasting.'
    ],
    seo: {
      metaTitle: 'Hyattsville & Route 1 Beer Road Trip Guide',
      metaDescription: 'Complete 1-day itinerary for exploring Prince George\'s County breweries and local spots, from Hyattsville to Riverdale Park.',
      keywords: ['Hyattsville Beer', 'Streetcar 82', 'Franklins Brewery', 'Denizens Brewing', 'Route 1 Craft Beer'],
    },
    content: `
      <p>Just minutes north of Washington D.C., Prince George's County boasts one of the most vibrant, walkable craft beer corridors in the State of Maryland.</p>

      <h2>Stop 1: Streetcar 82 Brewing Co.</h2>
      <p>Founded by graduates of Gallaudet University, Streetcar 82 is proudly Deaf-owned and operated. The taproom is a warm, inclusive community space serving classic Belgian Witbiers and crisp IPAs.</p>

      <h2>Stop 2: Franklin's Brewery</h2>
      <p>Continue down Baltimore Avenue to Franklin's, Prince George's County's original microbrewery and the world's only brewery-meets-toy-store!</p>

      <h2>Stop 3: Denizens Brewing Co.</h2>
      <p>Walk or bike north to Riverdale Park for <a href="/breweries/denizens-brewing">Denizens Brewing Co.</a>, a spacious taproom with a full dining menu and a relaxed neighborhood crowd.</p>
    `
  },
  {
    slug: 'maryland-farm-brewery-revolution',
    title: 'The Farm Brewery Revolution: Agricultural Craft Beer in Maryland',
    guideType: 'education',
    description: 'Learn how Maryland\'s pioneering Farm Brewery legislation unlocked a new era of agricultural craft brewing, soil-to-glass lagers, and scenic pine grove taprooms.',
    author: 'Dr. Arthur Vance',
    publishDate: 'August 18, 2025',
    region: 'Capital',
    county: 'Montgomery',
    categories: ['Farm Breweries', 'Agritourism', 'Local Ingredients'],
    image: 'https://images.unsplash.com/photo-1584225065152-4a1454aa3d4e?auto=format&fit=crop&q=80&w=800',
    recommendedStops: [
      canonicalBreweries.find(b => b.id === 'elder-pine')!,
      canonicalBreweries.find(b => b.id === 'upper-stem-brewery')!
    ],
    tips: [
      'Farm breweries are active agricultural sites—dress comfortably for outdoor pine groves and open fields.',
      'Visit during fall harvest for fresh-hop seasonal releases brewed with hops picked right on site.'
    ],
    seo: {
      metaTitle: 'Maryland Farm Brewery Law & Agricultural Craft Beer Guide',
      metaDescription: 'Educational deep-dive into Maryland farm brewing history, agritourism, and local malts.',
      keywords: ['Maryland Farm Brewery', 'Elder Pine', 'Upper Stem Brewery', 'Agritourism Maryland', 'Farm to Glass Beer'],
    },
    content: `
      <p>In 2012, Maryland enacted landmark Class 8 Farm Brewery legislation that transformed the state's craft beverage industry. This license allowed farmers to craft beer on agricultural land using home-grown grains and hops.</p>

      <h2>Soil-to-Glass Innovation at Elder Pine</h2>
      <p>Elder Pine Brewing & Blending in Gaithersburg embodies the pinnacle of farm brewing. Situated on an active pine farm, they blend traditional wood-aging techniques with estate-grown botanical ingredients.</p>

      <h2>Western Maryland: Upper Stem Brewery</h2>
      <p>The farm brewery model reaches across the state. <a href="/breweries/upper-stem-brewery">Upper Stem Brewery</a> northeast of Hagerstown grows grain, hops, herbs, and fruit on its own land and serves the results in a sample room with indoor and outdoor seating.</p>
    `
  },
  {
    slug: 'top-outdoor-beer-gardens-maryland',
    title: 'Curated Picks: Best Dog-Friendly Outdoor Beer Gardens in Maryland',
    guideType: 'curated_recommendations',
    description: 'Our top curated selections for spacious, dog-friendly outdoor beer gardens, pine groves, and urban plazas across Maryland.',
    author: 'Maryland Explorer',
    publishDate: 'September 5, 2025',
    region: 'Central',
    county: 'Baltimore City',
    categories: ['Dog Friendly', 'Outdoor Seating', 'Beer Gardens'],
    image: 'https://images.unsplash.com/photo-1571613316887-6f8d5cbf7ef7?auto=format&fit=crop&q=80&w=800',
    recommendedStops: [
      canonicalBreweries.find(b => b.id === 'union-craft')!,
      canonicalBreweries.find(b => b.id === 'peabody')!,
      canonicalBreweries.find(b => b.id === 'elder-pine')!,
      canonicalBreweries.find(b => b.id === 'sinepuxent-brewing-company')!
    ],
    relatedTrails: [
      mockTrails.find(t => t.id === 'baltimore-craft-loop')!
    ],
    tips: [
      'Bring a foldable water bowl for your pup during warm summer afternoons.',
      'Check individual taproom social pages for food truck schedules before heading out.'
    ],
    seo: {
      metaTitle: 'Best Outdoor Dog-Friendly Breweries & Beer Gardens in Maryland',
      metaDescription: 'Hand-picked selection of the finest dog-friendly taprooms and outdoor spaces in MD.',
      keywords: ['Dog Friendly Breweries Maryland', 'Union Collective', 'Peabody Heights', 'Sinepuxent Brewing', 'Outdoor Beer Gardens'],
    },
    content: `
      <p>Nothing beats enjoying a cold, locally brewed craft beer in the fresh outdoor air with your favorite four-legged friend by your side.</p>

      <h2>1. Union Collective Plaza (Baltimore City)</h2>
      <p>Union Craft Brewing features a vast outdoor plaza with ample shade, food vendors, and plenty of space for family and pets.</p>

      <h2>2. Peabody Heights Beer Garden (Baltimore City)</h2>
      <p>Located on the historic site of Old Oriole Park, Peabody Heights offers a vibrant, historic outdoor garden space surrounded by Baltimore history.</p>

      <h2>3. Sinepuxent Brewing Company (Berlin)</h2>
      <p><a href="/breweries/sinepuxent-brewing-company">Sinepuxent Brewing Company</a> is a dog-friendly farm brewery outside Berlin, with outdoor seating and live music on select days, making it an easy coastal stop with your pup.</p>
    `
  }
];
