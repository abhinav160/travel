import "dotenv/config";
import prisma from "../src/lib/db";
import * as bcrypt from "bcryptjs";


const defaultInterests = [
  "Trekking",
  "Backpacking",
  "Luxury Travel",
  "Road Trips",
  "Photography",
  "Camping",
  "Food Exploration",
  "Adventure Sports",
  "Cultural Tourism",
  "Solo Travel"
];

async function main() {
  console.log("Seeding started...");

  // 1. Seed Interests
  console.log("Creating default interests...");
  const interestMap: { [key: string]: string } = {};
  for (const name of defaultInterests) {
    const interest = await prisma.interest.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    interestMap[name] = interest.id;
  }
  console.log(`Created ${Object.keys(interestMap).length} interests.`);

  // 2. Create sample admin and normal users
  console.log("Creating sample users...");
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash("password123", salt);

  // Admin User
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@travelbuddy.com" },
    update: {},
    create: {
      email: "admin@travelbuddy.com",
      username: "admin_traveler",
      passwordHash,
      role: "ADMIN",
      isVerified: true,
      profile: {
        create: {
          fullName: "Alex Mercer (Admin)",
          bio: "Adventure seeker, platform administrator, and globetrotter.",
          age: 32,
          gender: "Male",
          country: "United States",
          city: "New York",
          travelStyle: "Backpacking",
          budgetRange: "Medium",
          profilePicture: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop",
        }
      }
    }
  });

  // Normal User 1 (Rohan)
  const user1 = await prisma.user.upsert({
    where: { email: "rohan@travelbuddy.com" },
    update: {},
    create: {
      email: "rohan@travelbuddy.com",
      username: "rohan_travels",
      passwordHash,
      role: "USER",
      isVerified: true,
      profile: {
        create: {
          fullName: "Rohan Sharma",
          bio: "Passionate photographer, food lover, and weekend road-tripper. Always down for camping under the stars.",
          age: 26,
          gender: "Male",
          country: "India",
          city: "New Delhi",
          travelStyle: "Backpacking",
          budgetRange: "Medium",
          profilePicture: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop",
        }
      }
    }
  });

  // Associate Rohan with interests
  await prisma.userInterest.createMany({
    data: [
      { userId: user1.id, interestId: interestMap["Photography"] },
      { userId: user1.id, interestId: interestMap["Camping"] },
      { userId: user1.id, interestId: interestMap["Road Trips"] },
      { userId: user1.id, interestId: interestMap["Food Exploration"] },
    ],
    skipDuplicates: true
  });

  // Normal User 2 (Priya)
  const user2 = await prisma.user.upsert({
    where: { email: "priya@travelbuddy.com" },
    update: {},
    create: {
      email: "priya@travelbuddy.com",
      username: "priya_adventures",
      passwordHash,
      role: "USER",
      isVerified: true,
      profile: {
        create: {
          fullName: "Priya Patel",
          bio: "Solo traveler and trekking enthusiast. Love scaling peaks and exploring cultural heritage sites.",
          age: 28,
          gender: "Female",
          country: "India",
          city: "Mumbai",
          travelStyle: "Solo Travel",
          budgetRange: "Medium",
          profilePicture: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop",
        }
      }
    }
  });

  // Associate Priya with interests
  await prisma.userInterest.createMany({
    data: [
      { userId: user2.id, interestId: interestMap["Trekking"] },
      { userId: user2.id, interestId: interestMap["Solo Travel"] },
      { userId: user2.id, interestId: interestMap["Photography"] },
      { userId: user2.id, interestId: interestMap["Cultural Tourism"] },
    ],
    skipDuplicates: true
  });

  // Normal User 3 (Emma)
  const user3 = await prisma.user.upsert({
    where: { email: "emma@travelbuddy.com" },
    update: {},
    create: {
      email: "emma@travelbuddy.com",
      username: "emma_luxury",
      passwordHash,
      role: "USER",
      isVerified: false,
      profile: {
        create: {
          fullName: "Emma Watson",
          bio: "Luxury traveler and fine dining connoisseur. Looking for travel buddies to share resort stays and city explorations.",
          age: 29,
          gender: "Female",
          country: "United Kingdom",
          city: "London",
          travelStyle: "Luxury Travel",
          budgetRange: "High",
          profilePicture: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop",
        }
      }
    }
  });

  // Associate Emma with interests
  await prisma.userInterest.createMany({
    data: [
      { userId: user3.id, interestId: interestMap["Luxury Travel"] },
      { userId: user3.id, interestId: interestMap["Food Exploration"] },
      { userId: user3.id, interestId: interestMap["Photography"] },
    ],
    skipDuplicates: true
  });

  // 3. Create sample Trip (Rohan creates a camping trip)
  console.log("Creating sample trips...");
  const startDate = new Date();
  startDate.setDate(startDate.getDate() + 30); // 30 days from now
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + 35); // 35 days from now

  const trip1 = await prisma.trip.create({
    data: {
      organizerId: user1.id,
      destination: "Manali & Kasol, Himachal Pradesh",
      country: "India",
      startDate,
      endDate,
      budget: 15000,
      description: "Planning a 5-day backpacking and camping trip to Manali and Kasol. We will camp at Kheerganga, explore local cafes, capture some stunning landscape photography, and enjoy evening bonfires. Open to anyone who loves nature and is cool with medium budget backpacking style!",
      maxGroupSize: 5,
      tripType: "Backpacking",
      status: "OPEN",
    }
  });

  // Associate trip1 with interests
  await prisma.tripInterest.createMany({
    data: [
      { tripId: trip1.id, interestId: interestMap["Backpacking"] },
      { tripId: trip1.id, interestId: interestMap["Camping"] },
      { tripId: trip1.id, interestId: interestMap["Photography"] },
      { tripId: trip1.id, interestId: interestMap["Food Exploration"] },
    ]
  });

  // Add Rohan as organizer in TripMember
  await prisma.tripMember.create({
    data: {
      tripId: trip1.id,
      userId: user1.id,
      status: "ACCEPTED",
    }
  });

  // Add Priya as a member who has joined
  await prisma.tripMember.create({
    data: {
      tripId: trip1.id,
      userId: user2.id,
      status: "ACCEPTED",
    }
  });

  // Add Emma as a pending requester
  await prisma.tripMember.create({
    data: {
      tripId: trip1.id,
      userId: user3.id,
      status: "PENDING",
    }
  });

  // 4. Create sample conversation and messages between Rohan and Priya
  console.log("Creating sample messaging conversations...");
  const conversation = await prisma.conversation.create({ data: {} });
  
  await prisma.conversationMember.createMany({
    data: [
      { conversationId: conversation.id, userId: user1.id },
      { conversationId: conversation.id, userId: user2.id }
    ]
  });

  await prisma.message.createMany({
    data: [
      { conversationId: conversation.id, senderId: user1.id, content: "Hey Priya! Thanks for joining the Manali trip! Are you excited for the Kheerganga trek?", isRead: true },
      { conversationId: conversation.id, senderId: user2.id, content: "Hey Rohan! Absolutely, I've heard so much about the hot springs at the top. Are you bringing your camera?", isRead: true },
      { conversationId: conversation.id, senderId: user1.id, content: "Yes! Bringing my DSLR and a tripod. We should definitely get some star trail shots at night.", isRead: false },
    ]
  });

  // 5. Create some dummy match records
  console.log("Generating pre-calculated matches...");
  const matchData = [
    {
      u1: user1.id,
      u2: user2.id,
      score: 88,
      reasons: [
        "You both enjoy Photography & Camping",
        "You are both located in India (New Delhi & Mumbai)",
        "You both prefer Medium budget trips"
      ]
    },
    {
      u1: user1.id,
      u2: user3.id,
      score: 42,
      reasons: [
        "You both share interest in Photography & Food Exploration",
        "However, you prefer Backpacking style while Emma prefers Luxury Travel, and your budgets are incompatible"
      ]
    },
    {
      u1: user2.id,
      u2: user3.id,
      score: 55,
      reasons: [
        "You both enjoy Photography",
        "Emma has a high budget range while you have a medium range"
      ]
    }
  ].map((m) => {
    const [sortedU1, sortedU2] = [m.u1, m.u2].sort();
    return {
      user1Id: sortedU1,
      user2Id: sortedU2,
      score: m.score,
      reasons: JSON.stringify(m.reasons),
    };
  });

  await prisma.match.createMany({
    data: matchData,
    skipDuplicates: true,
  });

  console.log("Seeding complete successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
