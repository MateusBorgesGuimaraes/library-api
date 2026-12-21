export enum RoutePolicies {
  // Usuário / perfil
  USER_READ_OWN = 'user:read:own',
  USER_UPDATE_OWN = 'user:update:own',

  // Catálogo de livros
  BOOK_READ = 'book:read',
  BOOK_CREATE = 'book:create',
  BOOK_UPDATE = 'book:update',
  BOOK_DELETE = 'book:delete',

  // Exemplares físicos
  BOOK_COPY_MANAGE = 'book-copy:manage',

  // Autores e categorias
  AUTHOR_MANAGE = 'author:manage',
  CATEGORY_MANAGE = 'category:manage',

  // Reservas
  RESERVATION_CREATE = 'reservation:create',
  RESERVATION_READ_OWN = 'reservation:read:own',
  RESERVATION_CANCEL_OWN = 'reservation:cancel:own',
  RESERVATION_MANAGE = 'reservation:manage',

  // Publicações
  POST_CREATE = 'post:create',
  POST_UPDATE = 'post:update',
  POST_DELETE = 'post:delete',
  POST_PUBLISH = 'post:publish',
  POST_READ_ALL = 'post:read:all',
  POST_CATEGORY_MANAGE = 'post-category:manage',

  // Eventos
  EVENT_CREATE = 'event:create',
  EVENT_UPDATE = 'event:update',
  EVENT_DELETE = 'event:delete',
  EVENT_PUBLISH = 'event:publish',
  EVENT_REGISTER = 'event:register',
  EVENT_CANCEL_OWN = 'event:cancel:own',
  EVENT_READ_ALL = 'event:read:all',
  EVENT_MANAGE_REGISTRATIONS = 'event:manage-registrations',

  // Administração de usuários
  USER_READ_ALL = 'user:read:all',
  USER_UPDATE_ROLE = 'user:update:role',
  USER_UPDATE_STATUS = 'user:update:status',
}
