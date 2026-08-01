export const typeDefs = `
  type User {
    id: ID!
    email: String!
    name: String
    createdAt: String!
  }

  type AuthSession {
    user: User!
    accessToken: String!
    refreshToken: String!
  }

  type TokenPair {
    accessToken: String!
    refreshToken: String!
  }

  type Query {
    me: User!
    health: String!
  }

  type Mutation {
    signup(email: String!, password: String!, name: String): AuthSession!
    login(email: String!, password: String!): AuthSession!
    refresh(refreshToken: String!): TokenPair!
    logout(refreshToken: String!): Boolean!
  }
`;
