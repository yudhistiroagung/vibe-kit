import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@vibe-kit/ui-kit';
import type { AdminUserItem } from '../../hooks/users';

export interface RegisteredUsersTableProps {
  users: AdminUserItem[];
  isLoading: boolean;
}

export function RegisteredUsersTable({ users, isLoading }: RegisteredUsersTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Registered web users</CardTitle>
        <CardDescription>
          Sanitized user records from the isolated web authentication pool.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Verified</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length ? (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant={user.emailVerified ? 'success' : 'outline'}>
                      {user.emailVerified ? 'Yes' : 'No'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(user.createdAt).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  {isLoading ? 'Loading users...' : 'No web users registered yet.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
