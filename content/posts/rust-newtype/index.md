---
title: "NewTypes: An old perspective"
description: "Rust is obvious about championing type safety. The NewType idiom is an example of where supporting it becomes subtle."
slug: rust-newtype
date: 2026-12-26
taxonomies:
  tags: ["software", "rust", "go"]
extra:
  subtitle: "Why couldn't we just do that in Go and C++?"
  featured_image: "hero.jpg"
---

I've expressed [my opinions about Rust](@/posts/rust.md) before,
and thankfully have been getting opportunities to champion it at work; this
includes a sadly non-recorded session called "Why Rust matters for SRE" which is
heavily based on the aforementioned opinion piece. My team has also decided to
give it a spin for an internal component, and I found myself raving about
[NewTypes][comprehensive-rust-newtypes] somewhat incoherently. This blog post is
for my teammates trying to make sense of what on earth I'm talking about.

[comprehensive-rust-newtypes]: https://google.github.io/comprehensive-rust/idiomatic/leveraging-the-type-system/newtype-pattern.html
  
Let's talk about email addresses. I'm picking on them because:

1. Every email address is literally just a string; there's no hidden metadata,
   it's quite rare to "construct" these (like you do URLs) - it's usually string
   in, string out.
2. Most strings are not valid[^validating] email addresses.
3. There is no sensible "default" email address; in particular, the empty string
   is not a valid email address.

[^validating]: In fact, validating email addresses correctly is harder than you expect. <https://blog.codinghorror.com/regex-use-vs-regex-abuse/>

## What NewType can do for email addresses

The NewType idiom goes hand-in-hand with another common idiom: "Parse, don't
validate"[^parse-dont-validate]. For example, it's quite common to pass email
addresses around as strings. When doing so, it's important to validate them:

[^parse-dont-validate]: Although I’d only heard this in the Rust context, the
[source][parse-dont-validate-source] actually talks about Haskell. As far as I
can tell, the reasoning is identical.

[parse-dont-validate-source]: https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/

```rust
impl User {
  fn set_email(&mut self, email: String) -> Result<()> {
    validate_email(&email)?;
    self.email = email;
    Ok(())
  }

  fn write_to_db(&self) -> Result<()> {
    // We're not sure we validated the email everywhere that can change it,
    // so better check again before committing it to storage.
    validate_email(&self.email)?;
    db.actually_write(self)
  }
}

fn validate_email(email: &str) -> Result<()> {
  if !email.contains("@") {
    return Err(EmailLacksAtSign);
  }
  // Ridiculously oversimplified, but critically, the empty string still
  // counts as invalid. We'll get back to that.
  Ok(())
}
```

This is not great; we're both repeating the validation, and it's very easy to
forget to validate. If we add a file-change listener for some config file with
email overrides, how certain are we that we validated those?

Instead, an email NewType would look like this:

```rust
pub struct Email(String); // Note: Email is public; the String is not

impl Email {
  pub fn parse(email: String) -> Result<Self> {
    if !email.contains("@") {
      return Err(EmailLacksAtSign);
    }
    Ok(Self(email))
  }
}
```

The `Email` type is now a 1-tuple, where the 1 member of the tuple is a
private[^module-privacy] `String`; this is a zero-cost abstraction. The idea is
that if we encounter an `Email`, it promises to be a valid email address; if it
isn't one, then that's a bug with the implementation of the `Email` type. It
cannot be caused by a bug in something *using* the `Email` type (and forgetting
to validate it). Then the `User` above becomes:

[^module-privacy]: Similar to Go, `pub struct Email(String)` means that `Email` is a public type for any module, but the inner `String` (which isn’t `pub`) is only accessible within the module. To get the guarantee across the crate, this needs to be in its own module.

```rust
impl User {
  fn set_email(&mut self, email: Email) -> Result<()> {
    self.email = email;
    // Presumably still might fail for other reasons, e.g.
    // duplicate emails, but `email` is guaranteed to be valid!
    Ok(())
  }

  fn write_to_db(&self) -> Result<()> {
    // Again, `email` is known-valid!
    db.actually_write(self)
  }
}
```

## Can't we do this in Go?

Almost! You might think we could get away with the following:

```go
type Email string

func Parse(email string) (Email, error) {
  if !strings.Contains(email, "@") {
    return "", fmt.Errorf("Invalid")
  }
  return Email(email), nil
}
```

However, this checks nothing; in this sense, Go is surprisingly weakly-typed.

```go
func main() {
  good, err := Parse("hello@world.com")
  if err != nil {
    panic(err)
  }
  send(good)
  good = "unchecked and invalid"
  send(good)
  send(Email("never even checked"))
  someString := "trivially converts"
  send(Email(someString))
  send("never even mentioned it should be an email")
}

func send(e Email) {
  fmt.Println(e)
}

// Output:
// hello@world.com
// unchecked and invalid
// never even checked
// trivially converts
// never even mentioned it should be an email
```

We can do better:

```go
type Email struct {
  value string
}

func Parse(email string) (Email, error) {
  if !strings.Contains(email, "@") {
    return Email{value: ""}, fmt.Errorf("Invalid")
  }
  return Email{value: email}, nil
}
```

Indeed it would now be impossible to pass strings around as though they're valid
`Email` instances, or to assign to `value` (because `value` is unexported).
However, there is one major shortcoming: In Go, it's impossible for a type *not*
to have a default value. Indeed, the error path has to return an `Email{value: ""}`
(can't even be `nil`, which also wouldn't be great), and the following
example will emit no errors:

```go
func main() {
  send(Email{}) // Effectively Email{value: ""}, even though it's unexported
}
```

## Can't we do this in C++?

Kinda! This would be similar to what we mean:

```cpp
class Email {
  std::string value_;
  explicit Email(std::string s) : value_(std::move(s)) {}
  // No automatic conversion from std::string to email
  // Specifying a constructor with a parameter removes the default constructor
public:
  static std::optional<Email> parse(std::string_view sv) {
    if (sv.find('@') == std::string_view::npos) return std::nullopt;
    return Email(std::string(sv));
  }
};
```

However, C++ also fails our guarantee - because of move semantics.

```cpp
int main() {
  std::optional<Email> maybe_email = Email::parse("hello@world.com");

  if (!maybe_email) {
    return 1;
  }

  Email e = std::move(*maybe_email);
  send(std::move(e));
  // After e was "moved", it's now in a "valid but unspecified"
  // state, likely empty. We're not *supposed* to access it, but
  // nothing prevents that; e.g. we can do this:
  send(std::move(e));

  return 0;
}
```

Although you could delete the move constructor, it’d now mean silently falling
back to copying; also deleting the copy constructor is quite excessive, and
would make using emails awkward in e.g. `optional` and `vector`. Although
`clang-tidy` can check for some cases of use-after-move, it only catches
completely straightforward cases.

## Other ceremony reductions

The full Rust version would probably look more like this:

```rust
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(try_from = "String")]
pub struct Email(String);

impl Email {
  pub fn parse(email: String) -> Result<Self> {
    if !email.contains("@") {
      return Err("Email lacks '@'");
    }
    Ok(Self(email))
  }
}

impl AsRef<str> for Email {
  fn as_ref(&self) -> &str {
    &self.0
  }
}

impl TryFrom<String> for Email {
    type Error = &'static str;
    fn try_from(s: String) -> Result<Self, Self::Error> { Self::parse(s) }
}
```

This provides:

- A "debug string" formatter (`println!("{:?}", some_email)`)
- The (explicit) `.clone()` method
- Equality checks (`PartialEq`)
- Guarantee that those are [reflexive][eq-trait] (`Eq`)
- Support for usage as a key in a `HashSet`, `HashMap`, etc
- A standard `as_ref()` method which is used by functions that receive a
  "string-like"; that is, an `impl AsRef<str>` type is "thing that can be
  (cheaply) viewed as a `&str`".
- Automatic serialization and deserialization (e.g. as JSON), where
  deserializing automatically goes through `TryFrom` and therefore `parse`.

[eq-trait]: https://doc.rust-lang.org/std/cmp/trait.Eq.html

Those are mostly possible in Go and C++, but require significantly more ceremony.

## Conclusion

Although the NewType idiom is technically mostly possible in other languages,
it's not as widely used. For our Email address example, it's common practice to
just pass raw strings around. Partly, this is because NewType would require more
ceremony in other languages. Even then, its guarantees wouldn’t be quite as
strong.

Amongst the advantages of writing idiomatic Rust, my favorite is that code
becomes much easier to review. If invalid states cannot be represented by a
type, that’s one thing off my mental plate as a reviewer. And when reviewing
work - my own (AI-assisted or otherwise) or that of prolific teammates (again,
AI-assisted or otherwise) - that adds up.

If you're a new Rust enjoyer, please consider encapsulating your types! Your
reviewer will thank you.
