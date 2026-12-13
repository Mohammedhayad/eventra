import dotenv from 'dotenv'
import mongoose from 'mongoose'
import connectDB from '../config/db.js'
import Club from '../models/Club.js'

dotenv.config()

const clubs = [
  { name: 'IEEE Aerospace and Electronic Systems Society (AESS)', shortCode: 'AESS', category: 'Professional Societies', description: 'A professional society focused on aerospace and defence systems.' },
  { name: 'IEEE Antennas and Propagation Society (APS)', shortCode: 'APS', category: 'Professional Societies', description: 'A technical community for antennas, propagation and related communications technologies.' },
  { name: 'IEEE Microwave Theory and Technology Society (MTTS)', shortCode: 'MTTS', category: 'Professional Societies', description: 'A professional community focused on microwave theory and technology.' },
  { name: 'IEEE Circuits and Systems Society', category: 'Professional Societies', description: 'A technical society focused on electronics, circuit design and systems.' },
  { name: 'IEEE Computational Intelligence Society', category: 'Professional Societies', description: 'A community for artificial intelligence, machine learning, neural networks and computational intelligence.' },
  { name: 'IEEE Communications Society', category: 'Professional Societies', description: 'A professional society for computer networks and communication technologies.' },
  { name: 'IEEE Computer Society', category: 'Professional Societies', description: 'A computing community covering computer science, software engineering and professional technical exposure.' },
  { name: 'IEEE Engineering in Medicine and Biology Society (EMBS)', shortCode: 'EMBS', category: 'Professional Societies', description: 'A professional society at the intersection of engineering, biology and biomedical applications.' },
  { name: 'IEEE Information Theory Society', category: 'Professional Societies', description: 'A community focused on information theory, communication and data transmission.' },
  { name: 'IEEE Power and Energy Society', category: 'Professional Societies', description: 'A professional community focused on electrical power and energy systems.' },
  { name: 'IEEE Photonics Society', category: 'Professional Societies', description: 'A technical society for optical and photonic technologies.' },
  {
    name: 'IEEE Robotics and Automation Society (RAS)',
    shortCode: 'RAS',
    category: 'Professional Societies',
    secondaryCategories: ['Technical Clubs'],
    description: 'A robotics and automation community combining programming with hardware. The analysis highlights embedded systems, IoT and student project work.',
  },
  { name: 'IEEE Signal Processing Society', category: 'Professional Societies', description: 'A technical community for signal processing, data analysis and applied computing.' },
  { name: 'IEEE Student Branch', category: 'Professional Societies', description: 'The campus IEEE community, providing broader student activities and professional exposure. Ask about membership, project teams and workshops.' },
  { name: 'IEEE Women in Engineering (WIE)', shortCode: 'WIE', category: 'Professional Societies', description: 'A community supporting women in engineering and professional development.' },
  { name: 'IETE Club', shortCode: 'IETE', category: 'Professional Societies', description: 'A professional community focused on electronics and telecommunications.' },
  { name: 'ISTE Club', shortCode: 'ISTE', category: 'Professional Societies', description: 'A technical education community supporting professional development.' },
  { name: 'Access Denied – Cybersecurity', category: 'Technical Clubs', description: 'A cybersecurity community focused on ethical security, digital forensics and vulnerability awareness. The analysis mentions workshops and expert sessions through its Cybernexions technical wing; confirm current activities with the club.' },
  { name: 'Coding Club', category: 'Technical Clubs', description: 'A programming community for competitive coding, hackathons and technical interview preparation. The analysis references CodeMastery, Diamante Devhub and HackSphere.' },
  { name: 'OSCode Club', category: 'Technical Clubs', description: 'An open-source software community covering Git, GitHub and collaborative development. The analysis describes workshops, speaker sessions and its Git.Set.Go bootcamp.' },
  { name: 'GenAI Club – BMSIT GenAI Edge', category: 'Technical Clubs', description: 'A community exploring generative AI, large language models and AI research, with ethical AI and interdisciplinary projects among the documented themes.' },
  { name: 'BR[AI]NIUM', category: 'Technical Clubs', description: 'An AI and machine-learning community associated with the Department of AI & ML, with Python, practical projects, workshops and the NEURONOVA hackathon noted in the analysis.' },
  { name: 'ASTRA', category: 'Technical Clubs', description: 'A defence-technology community exploring autonomous systems, cybersecurity, secure communications and software applications. Some items in the analysis are described as plans; verify what is currently active.' },
  { name: 'AR/VR Hub', category: 'Technical Clubs', description: 'A technical community for exploring augmented and virtual reality.' },
  { name: 'Eyantra', category: 'Technical Clubs', description: 'A robotics community with an emphasis on practical engineering.' },
  { name: 'Motorheads', category: 'Technical Clubs', description: 'A student community for automotive and motorsport interests.' },
  {
    name: 'HEADSPACE',
    category: 'Technical Clubs',
    secondaryCategories: ['Literature & Communication Clubs'],
    description: 'A communication-focused community associated with podcasting and conversations.',
  },
  {
    name: 'Quizcraft',
    category: 'Technical Clubs',
    secondaryCategories: ['Literature & Communication Clubs'],
    description: 'A quiz community centred on general knowledge and intellectual competitions.',
  },
  {
    name: 'Model United Nations (MUN) Society',
    category: 'Technical Clubs',
    secondaryCategories: ['Professional & Social Exposure'],
    description: 'A student community for diplomacy, debate and international affairs.',
  },
  { name: 'Epoch Society', category: 'Technical Clubs', description: 'Listed as a student community in the analysis, which does not provide specific activity details. Contact the club to learn about current projects and events.' },
  { name: 'Anvaya', category: 'Technical Clubs', description: 'Listed as a student community in the analysis, which does not provide specific activity details. Contact the club to learn about current projects and events.' },
  { name: 'Alterino', category: 'Technical Clubs', description: 'Listed as a student community in the analysis, which does not provide specific activity details. Contact the club to learn about current projects and events.' },
  { name: 'Cultural Club', category: 'Cultural & Performing Arts Clubs', description: 'Part of the campus cultural and performing-arts community. The analysis lists this group alongside drama, music and photography, but does not detail its current activities.' },
  { name: 'Drama Club', category: 'Cultural & Performing Arts Clubs', description: 'A performing-arts community listed in the analysis; specific activities and recruitment details are not provided.' },
  { name: 'RUSHANG Music Club', category: 'Cultural & Performing Arts Clubs', description: 'A music community listed among the campus performing-arts clubs; specific activities and recruitment details are not provided.' },
  { name: 'Photography Club', category: 'Cultural & Performing Arts Clubs', description: 'A creative community listed in the campus cultural and performing-arts group; specific activities are not detailed in the analysis.' },
  { name: 'Literary Society', category: 'Literature & Communication Clubs', description: 'Listed under literature and communication. The analysis does not provide specific activities or current recruitment details.' },
  { name: 'Rotaract', category: 'Social Responsibility Clubs', description: 'Listed among the campus social-responsibility communities. Contact the club for current service projects and participation details.' },
  { name: 'NSS', category: 'Social Responsibility Clubs', description: 'Listed among the campus social-responsibility communities. Contact the club for current service projects and participation details.' },
  { name: 'Joy of Giving', category: 'Social Responsibility Clubs', description: 'Listed among the campus social-responsibility communities. Contact the club for current service projects and participation details.' },
  { name: 'Unnat Bharat Abhiyan', category: 'Social Responsibility Clubs', description: 'Listed among the campus social-responsibility communities. Contact the club for current projects and participation details.' },
  { name: 'Eco-Club (OIKOS)', category: 'Environment Clubs', description: 'Listed as an environment-focused campus club. The analysis does not specify its current activities.' },
  { name: 'Money Plant Club', category: 'Environment Clubs', description: 'Listed as an environment-focused campus club. The analysis does not specify its current activities.' },
  { name: 'Nature Watch Club', category: 'Environment Clubs', description: 'The analysis highlights environment activities associated with this club, including tree planting, seed bombing, vermicomposting and rainwater harvesting.' },
  { name: 'NCC', category: 'National Service', description: 'Listed as a national-service opportunity. The analysis does not detail current training or enrollment information.' },
  { name: 'Civil Defence-related activities', category: 'National Service', description: 'Listed under national service; the analysis notes civil-defence-related social-service initiatives but does not give a current schedule.' },
  { name: 'Gender Champion Cell', category: 'Inclusion & Welfare Cells', description: 'Listed among the campus inclusion and welfare cells. Contact the cell for current programs and support information.' },
  { name: 'Women Empowerment Cell', category: 'Inclusion & Welfare Cells', description: 'Listed among the campus inclusion and welfare cells. Contact the cell for current programs and participation information.' },
  { name: 'SC/ST Cell', category: 'Inclusion & Welfare Cells', description: 'Listed among the campus inclusion and welfare cells. Contact the cell for current support and program information.' },
  { name: 'Melton Foundation Club', category: 'Professional & Social Exposure', description: 'Listed under professional and social exposure. The analysis does not provide specific activities or recruitment details.' },
  { name: 'BIS Club', category: 'Professional & Social Exposure', description: 'Listed under professional and social exposure. Contact the club for its current activities and participation details.' },
  { name: 'ICE Student Chapter', category: 'Professional & Social Exposure', description: 'Listed under professional and social exposure. Contact the chapter for its current activities and participation details.' },
]

const seedClubs = async () => {
  await connectDB()

  try {
    const operations = clubs.map(({ name, ...fields }) => ({
      updateOne: {
        filter: { name },
        update: {
          $set: {
            ...fields,
            description: fields.description || 'Details are limited in the supplied analysis; contact the club to confirm current activities.',
            shortCode: fields.shortCode || '',
            secondaryCategories: fields.secondaryCategories || [],
            isActive: true,
          },
          $setOnInsert: { name },
        },
        upsert: true,
      },
    }))

    await Club.bulkWrite(operations, { ordered: false })
    console.log(`Seeded ${clubs.length} campus clubs and societies`)
  } finally {
    await mongoose.connection.close()
  }
}

seedClubs().catch((error) => {
  console.error(`Club seed failed: ${error.message}`)
  process.exitCode = 1
})
