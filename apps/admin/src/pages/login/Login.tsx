import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  FormInput,
} from '@vibe-kit/ui-kit';
import { useLogin } from './Login.hook';

export function Login() {
  const { control, isSubmitting, serverError, handleSubmit } = useLogin();

  return (
    <div className="mx-auto max-w-md pt-8">
      <Card>
        <CardHeader>
          <CardTitle>Admin sign in</CardTitle>
          <CardDescription>
            Operator access only. Admin accounts are provisioned via database seed or invite.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {serverError ? <Alert variant="destructive">{serverError}</Alert> : null}
            <FormInput
              control={control}
              name="email"
              label="Admin email"
              type="email"
              autoComplete="email"
              placeholder="admin@example.com"
            />
            <FormInput
              control={control}
              name="password"
              label="Password"
              type="password"
              autoComplete="current-password"
            />
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
