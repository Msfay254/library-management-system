import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Clear old catalog data (children first, then parents) so the seed can be re-run safely
  await prisma.borrowRequest.deleteMany();
  await prisma.review.deleteMany();
  await prisma.book.deleteMany();
  await prisma.genre.deleteMany();

  // 4 genres
  const genreNames = ["Fantasy", "Science Fiction", "Mystery", "Biography"];
  const genres = await Promise.all(
    genreNames.map((name) =>
      prisma.genre.create({
        data: { name, slug: name.toLowerCase().replace(/\s+/g, "-") },
      }),
    ),
  );

  // 16 books spread across the 4 genres (4 each)
  const sampleBooks = [
    { title: "The Hobbit", author: "J.R.R. Tolkien", genre: "Fantasy" },
    { title: "A Wizard of Earthsea", author: "Ursula K. Le Guin", genre: "Fantasy" },
    { title: "The Name of the Wind", author: "Patrick Rothfuss", genre: "Fantasy" },
    { title: "Mistborn", author: "Brandon Sanderson", genre: "Fantasy" },
    { title: "Dune", author: "Frank Herbert", genre: "Science Fiction" },
    { title: "Neuromancer", author: "William Gibson", genre: "Science Fiction" },
    { title: "The Left Hand of Darkness", author: "Ursula K. Le Guin", genre: "Science Fiction" },
    { title: "Foundation", author: "Isaac Asimov", genre: "Science Fiction" },
    { title: "The Big Sleep", author: "Raymond Chandler", genre: "Mystery" },
    { title: "And Then There Were None", author: "Agatha Christie", genre: "Mystery" },
    { title: "The Hound of the Baskervilles", author: "Arthur Conan Doyle", genre: "Mystery" },
    { title: "Gone Girl", author: "Gillian Flynn", genre: "Mystery" },
    { title: "Educated", author: "Tara Westover", genre: "Biography" },
    { title: "The Diary of a Young Girl", author: "Anne Frank", genre: "Biography" },
    { title: "Long Walk to Freedom", author: "Nelson Mandela", genre: "Biography" },
    { title: "Steve Jobs", author: "Walter Isaacson", genre: "Biography" },
  ];

  let isbnNumber = 1;
  for (const book of sampleBooks) {
    const genre = genres.find((g) => g.name === book.genre);
    if (!genre) {
      throw new Error(`Unknown genre: ${book.genre}`);
    }
    await prisma.book.create({
      data: {
        title: book.title,
        author: book.author,
        // Sample ISBNs (not real), numbered so they are always unique
        isbn: `978000000${String(isbnNumber++).padStart(4, "0")}`,
        description: `${book.title} by ${book.author}.`,
        totalCopies: 3,
        availableCopies: 3,
        genreId: genre.id,
      },
    });
  }

  // Bookable spaces (upsert by name, so re-running never duplicates them)
  const spaces = [
    { name: "Study Room A", capacity: 4, description: "Small room with a whiteboard" },
    { name: "Study Room B", capacity: 6, description: "Room for small groups" },
    { name: "Quiet Reading Room", capacity: 20, description: "Silent individual study" },
    { name: "Computer Lab", capacity: 12, description: "Desktop computers and a printer" },
    { name: "Group Discussion Room", capacity: 10, description: "Large table and a screen" },
  ];
  for (const space of spaces) {
    await prisma.space.upsert({
      where: { name: space.name },
      update: { capacity: space.capacity, description: space.description },
      create: space,
    });
  }

  // Demo accounts. Passwords are stored as bcrypt hashes, never as plain text.
  const librarianHash = await bcrypt.hash("Librarian123!", 10);
  await prisma.user.upsert({
    where: { email: "librarian@example.com" },
    update: { password: librarianHash, role: "LIBRARIAN" },
    create: { email: "librarian@example.com", password: librarianHash, role: "LIBRARIAN" },
  });
  const patronHash = await bcrypt.hash("Patron123!", 10);
  await prisma.user.upsert({
    where: { email: "patron@example.com" },
    update: { password: patronHash, role: "PATRON" },
    create: { email: "patron@example.com", password: patronHash, role: "PATRON" },
  });

  const genreCount = await prisma.genre.count();
  const bookCount = await prisma.book.count();
  console.log(`Seed complete: ${genreCount} genres, ${bookCount} books, 2 demo users`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
