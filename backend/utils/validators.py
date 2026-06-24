from marshmallow import Schema, fields, validate, validates, ValidationError

class UserRegisterSchema(Schema):
    username = fields.Str(required=True, validate=validate.Length(min=3, max=50))
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate.Length(min=6, max=100))
    full_name = fields.Str(validate=validate.Length(max=100))
    phone = fields.Str(validate=validate.Length(max=20))

class UserLoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True)

class UserUpdateSchema(Schema):
    username = fields.Str(validate=validate.Length(min=3, max=50))
    email = fields.Email()
    full_name = fields.Str(validate=validate.Length(max=100))
    phone = fields.Str(validate=validate.Length(max=20))
    address = fields.Str(validate=validate.Length(max=500))
    avatar = fields.Url()

class PasswordChangeSchema(Schema):
    current_password = fields.Str(required=True)
    new_password = fields.Str(required=True, validate=validate.Length(min=6, max=100))

class ProductSchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=1, max=200))
    description = fields.Str(validate=validate.Length(max=2000))
    price = fields.Float(required=True, validate=validate.Range(min=0))
    original_price = fields.Float(validate=validate.Range(min=0))
    category_id = fields.Str(required=True)
    images = fields.List(fields.Url())
    stock = fields.Int(validate=validate.Range(min=0))
    featured = fields.Bool()
    brand = fields.Str(validate=validate.Length(max=100))
    specifications = fields.Dict()

class CategorySchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    description = fields.Str(validate=validate.Length(max=500))
    parent_id = fields.Str(allow_none=True)
    image = fields.Url()
    icon = fields.Str(validate=validate.Length(max=50))
    color = fields.Str(validate=validate.Regexp(r'^#[0-9A-Fa-f]{6}$'))
    is_active = fields.Bool()
    order = fields.Int(validate=validate.Range(min=0))

class PaginationSchema(Schema):
    page = fields.Int(validate=validate.Range(min=1), load_default=1)
    limit = fields.Int(validate=validate.Range(min=1, max=100), load_default=12)


class RegisterSendOTPSchema(Schema):
    """Bước 1: gửi OTP xác thực email trước khi tạo tài khoản."""
    username = fields.Str(required=True, validate=validate.Length(min=3, max=50))
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate.Length(min=6, max=100))
    full_name = fields.Str(validate=validate.Length(max=100))
    phone = fields.Str(validate=validate.Length(max=20))


class RegisterVerifySchema(Schema):
    """Bước 2: xác nhận OTP để hoàn tất tạo tài khoản."""
    email = fields.Email(required=True)
    code = fields.Str(required=True, validate=validate.Regexp(r'^\d{6}$'))

class ProductFilterSchema(PaginationSchema):
    category_id = fields.Str()
    search = fields.Str()
    min_price = fields.Float(validate=validate.Range(min=0))
    max_price = fields.Float(validate=validate.Range(min=0))
    sort_by = fields.Str(
        validate=validate.OneOf(['created_at', 'price', 'name', 'stock']),
        load_default='created_at'
    )
    sort_order = fields.Str(
        validate=validate.OneOf(['asc', 'desc']),
        load_default='desc'
    )
    featured = fields.Bool()
