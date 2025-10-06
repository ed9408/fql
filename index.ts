import { FQL } from "./src";

const queries = [
    `GET * FROM "test-data/users.json" WHERE _id = "68e188373d6b375b2b4f74da"`,
    `GET first_name, last_name FROM "test-data/users.json" WHERE active = true`,
    `GET first_name, last_name FROM "test-data/users.json" WHERE active = false`,
    `GET * FROM "test-data/users.json" WHERE gender = "female" AND age < 30`,
    `GET * FROM "test-data/users.json"`,
]

const schema = {
    "_id": "string",
    "active": "boolean",
    "age": "number",
    "first_name": "string",
    "last_name": "string",
    "gender": "string",
    "email": "string",
    "registered": "string",
}

const fql = new FQL(schema);

console.log(`========== QUERIES ==========`);

for (const query of queries) {
    console.log(`Query: ${query}`);
    const result = await fql.execute(query);
    console.log(result);
    console.log(`========================================`);
}
